// The public chat routes (/api/chat, /api/yazhi/chat, /api/yazhi/tamil) and
// the agent lookup, called directly with fetch faked. No server, no network.
//   node --test --experimental-strip-types --import ./scripts/api-kernel.hooks.mjs \
//     --import ./packages/i18n/scripts/ts-resolve.mjs src/lib/chat/routes.test.mjs
import { registerHooks } from "node:module";
import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";

// The kernel hooks stub next/server; these routes need the real NextRequest
// (req.cookies). server-only is an empty marker.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/server") {
      return { url: new URL("../../../node_modules/next/server.js", import.meta.url).href, shortCircuit: true };
    }
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    return next(specifier, context);
  },
});

const { NextRequest } = await import("next/server");
const { POST: chatPost } = await import("@/app/api/chat/route.ts");
const { POST: yazhiChatPost } = await import("@/app/api/yazhi/chat/route.ts");
const { POST: tamilPost } = await import("@/app/api/yazhi/tamil/route.ts");
const { getAgent, AGENTS } = await import("./agents.ts");

const routes = [
  ["/api/chat", chatPost],
  ["/api/yazhi/chat", yazhiChatPost],
  ["/api/yazhi/tamil", tamilPost],
];

const realFetch = globalThis.fetch;
const savedEnv = {};
let calls = [];

beforeEach(() => {
  for (const key of ["YAZHI_API_URL", "SARVAM_API_KEY", "SARVAM_BASE_URL"]) savedEnv[key] = process.env[key];
  delete process.env.YAZHI_API_URL;
  process.env.SARVAM_API_KEY = "test-sarvam-key";
  process.env.SARVAM_BASE_URL = "http://sarvam.test";
  calls = [];
});

afterEach(() => {
  globalThis.fetch = realFetch;
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function post(path, body, headers = {}) {
  return new NextRequest(`https://yazhi.dev${path}`, {
    method: "POST",
    headers: { host: "yazhi.dev", origin: "https://yazhi.dev", "content-type": "application/json", ...headers },
    body,
    ...(body instanceof ReadableStream ? { duplex: "half" } : {}),
  });
}

const validBody = (path) =>
  path === "/api/yazhi/tamil"
    ? JSON.stringify({ text: "vanakkam" })
    : JSON.stringify({ agentId: AGENTS[0].id, messages: [{ role: "user", content: "வணக்கம்" }] });

test("requests with no Origin, or a foreign Origin, are refused with 403", async () => {
  for (const [path, handler] of routes) {
    const noOrigin = post(path, validBody(path));
    noOrigin.headers.delete("origin");
    assert.equal((await handler(noOrigin)).status, 403, `${path} without Origin`);
    assert.equal(
      (await handler(post(path, validBody(path), { origin: "https://evil.example" }))).status,
      403,
      `${path} with foreign Origin`,
    );
  }
});

test("a null, array or primitive JSON body is a 400, not a 500", async () => {
  for (const [path, handler] of routes) {
    for (const body of ["null", "[]", "\"text\"", "42", "true"]) {
      const res = await handler(post(path, body));
      assert.equal(res.status, 400, `${path} with body ${body}`);
    }
  }
});

test("/api/yazhi/tamil refuses a body over 16 KiB before parsing it", async () => {
  const big = JSON.stringify({ text: "a".repeat(20 * 1024) });
  assert.equal((await tamilPost(post("/api/yazhi/tamil", big))).status, 413);

  // chunked, no Content-Length: the read stops once the cap is passed
  let pulled = 0;
  const stream = new ReadableStream(
    {
      pull(controller) {
        pulled += 1;
        if (pulled > 200) return controller.close();
        controller.enqueue(new TextEncoder().encode("x".repeat(1024)));
      },
    },
    { highWaterMark: 0 },
  );
  const res = await tamilPost(post("/api/yazhi/tamil", stream));
  assert.equal(res.status, 413);
  assert.ok(pulled < 200, `stopped reading early (pulled ${pulled})`);
});

test("agent ids that name prototype members are unknown agents", async () => {
  for (const id of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
    assert.equal(getAgent(id), undefined, id);
    const res = await chatPost(post("/api/chat", JSON.stringify({ agentId: id, messages: [] })));
    assert.equal(res.status, 400, id);
  }
  assert.equal(getAgent(AGENTS[0].id)?.id, AGENTS[0].id);
});

const { SARVAM_CHAT_TIMEOUT_MS, SARVAM_TRANSLATE_TIMEOUT_MS } = await import("./upstream.ts");

async function ndjsonText(res) {
  return (await res.text()).trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
}

test("Sarvam failures reach the visitor as generic text, with the detail only in the log", async () => {
  const logged = [];
  const realError = console.error;
  console.error = (...args) => logged.push(args.map(String).join(" "));
  try {
    // upstream error body is not passed on
    globalThis.fetch = async () =>
      new Response("secret upstream detail: invalid subscription", { status: 401, statusText: "Unauthorized" });
    for (const [path, handler] of routes.filter(([p]) => p !== "/api/yazhi/tamil")) {
      const res = await handler(post(path, validBody(path)));
      assert.equal(res.status, 200, path);
      const chunks = await ndjsonText(res);
      const text = JSON.stringify(chunks);
      assert.match(text, /"error"/, path);
      assert.doesNotMatch(text, /secret upstream detail|SARVAM_API_KEY/, path);
      assert.match(chunks[0].error, /\(ref [0-9a-f]{8}\)/, path);
    }
    assert.ok(logged.some((line) => line.includes("secret upstream detail")), "detail is logged");

    // missing key: the env var name is not shown
    delete process.env.SARVAM_API_KEY;
    const res = await yazhiChatPost(post("/api/yazhi/chat", validBody("/api/yazhi/chat")));
    const chunks = await ndjsonText(res);
    assert.doesNotMatch(chunks[0].error, /SARVAM_API_KEY/);
    assert.ok(logged.some((line) => line.includes("SARVAM_API_KEY is not set")));
  } finally {
    console.error = realError;
  }
});

test("a last SSE event without a trailing newline is still delivered", async () => {
  const sse =
    'data: {"choices":[{"delta":{"content":"வணக்கம்"}}]}\n\n' +
    'data: {"choices":[{"delta":{"content":" உலகம்"}}]}';
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).endsWith("/translate")) return new Response("{}", { status: 500 });
    return new Response(sse, { status: 200, headers: { "content-type": "text/event-stream" } });
  };
  const res = await yazhiChatPost(
    post("/api/yazhi/chat", JSON.stringify({ messages: [{ role: "user", content: "வணக்கம்" }] })),
  );
  const chunks = await ndjsonText(res);
  assert.equal(chunks.map((c) => c.text ?? "").join(""), "வணக்கம் உலகம்");
  assert.deepEqual(chunks.at(-1), { done: true });
});

test("Sarvam calls carry an abort signal, and a stalled chat upstream answers 504", async () => {
  const seen = [];
  globalThis.fetch = (url, init) => {
    seen.push({ url: String(url), signal: init.signal });
    return new Promise((_, reject) => {
      init.signal.addEventListener("abort", () => reject(init.signal.reason), { once: true });
    });
  };
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const tamilPending = tamilPost(post("/api/yazhi/tamil", JSON.stringify({ text: "hello" })));
    await new Promise((resolve) => setImmediate(resolve));
    mock.timers.tick(SARVAM_TRANSLATE_TIMEOUT_MS);
    assert.equal((await tamilPending).status, 504);

    const chatPending = yazhiChatPost(
      post("/api/yazhi/chat", JSON.stringify({ messages: [{ role: "user", content: "hello" }] })),
    );
    for (let i = 0; i < 5; i += 1) await new Promise((resolve) => setImmediate(resolve));
    mock.timers.tick(SARVAM_TRANSLATE_TIMEOUT_MS);
    for (let i = 0; i < 5; i += 1) await new Promise((resolve) => setImmediate(resolve));
    mock.timers.tick(SARVAM_CHAT_TIMEOUT_MS);
    assert.equal((await chatPending).status, 504);
  } finally {
    mock.timers.reset();
  }
  assert.ok(seen.length >= 2);
  for (const call of seen) assert.ok(call.signal instanceof AbortSignal, `${call.url} has a signal`);
});
