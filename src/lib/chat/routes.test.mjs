// The public chat routes (/api/chat, /api/yazhi/chat, /api/yazhi/tamil) and
// the agent lookup, called directly with fetch faked. No server, no network.
//   node --test --experimental-strip-types --import ./scripts/api-kernel.hooks.mjs \
//     --import ./packages/i18n/scripts/ts-resolve.mjs src/lib/chat/routes.test.mjs
import { registerHooks } from "node:module";
import { test, beforeEach, afterEach } from "node:test";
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
