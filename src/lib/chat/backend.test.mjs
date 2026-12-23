// The Bridge's server half: what /chat sends to yazhi-api and what it
// re-streams to the browser. fetch is stubbed; no server, no network.
import { test, before, afterEach } from "node:test";
import assert from "node:assert/strict";

let streamFromBackend;
let calls = [];
const realFetch = globalThis.fetch;

before(async () => {
  process.env.YAZHI_API_URL = "http://api.test";
  process.env.YAZHI_API_KEY = "test-app-key";
  ({ streamFromBackend } = await import("./backend.ts"));
});

afterEach(() => {
  globalThis.fetch = realFetch;
  calls = [];
});

function answer(body, init = {}) {
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" }, ...init });
  };
}

async function lines(stream) {
  const text = await new Response(stream).text();
  return text.trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
}

const kural = {
  id: "kural",
  provider: "adhan",
  model: "adhan",
  systemPrompt: "You are Kural.",
};

const sse = [
  `data: ${JSON.stringify({ choices: [{ delta: { role: "assistant", content: "" } }], yazhi: { run_id: "r1", agent: "kural" } })}\n\n`,
  `data: ${JSON.stringify({ choices: [{ delta: { content: "சரி" } }] })}\n\n`,
  "data: [DONE]\n\n",
].join("");

test("an Adhan agent is sent as metadata.agent with the chosen language", async () => {
  answer(sse);
  const out = await lines(
    await streamFromBackend({ agent: kural, messages: [{ role: "user", content: "vpn" }], language: "ta" })
  );

  assert.equal(calls[0].url, "http://api.test/v1/chat/completions");
  const headers = calls[0].options.headers;
  assert.equal(headers.Authorization, "Bearer test-app-key");
  assert.equal(headers["x-yazhi-language"], "ta");
  const body = JSON.parse(calls[0].options.body);
  assert.deepEqual(body.metadata, { agent: "kural" });
  assert.equal(body.stream, true);
  assert.equal(body.messages[0].role, "system");

  assert.deepEqual(out, [{ agent: "kural" }, { text: "சரி" }, { done: true }]);
});

test("guru reaches yazhi-api as guru, as the person; no language means no header", async () => {
  answer(sse);
  await lines(await streamFromBackend({ agent: { ...kural, id: "guru" }, messages: [], sessionToken: "person-jwt" }));
  assert.deepEqual(JSON.parse(calls[0].options.body).metadata, { agent: "guru" });
  assert.equal(calls[0].options.headers.Authorization, "Bearer person-jwt");
  assert.equal("x-yazhi-language" in calls[0].options.headers, false);
});

test("a Circle agent without a session is refused before any call", async () => {
  answer(sse);
  const out = await lines(await streamFromBackend({ agent: { ...kural, id: "nyaya" }, messages: [] }));
  assert.equal(calls.length, 0, "yazhi-api must not be called on the shared key");
  assert.equal(out.length, 1);
  assert.match(out[0].error, /Sign in/);
});

test("a session is never forwarded for a non-Circle agent", async () => {
  answer(sse);
  await lines(await streamFromBackend({ agent: kural, messages: [], sessionToken: "person-jwt" }));
  assert.equal(calls[0].options.headers.Authorization, "Bearer test-app-key");
});

test("a guest agent carries no yazhi-api agent id", async () => {
  answer(sse);
  await lines(
    await streamFromBackend({ agent: { ...kural, id: "yazh-guide", provider: "gemini", model: "gemini" }, messages: [] })
  );
  assert.equal("metadata" in JSON.parse(calls[0].options.body), false);
});

test("an edge refusal is shown as its own sentence", async () => {
  answer(JSON.stringify({ error: { code: "unsupported_model", message: "model gemini is not served here" } }), {
    status: 400,
    headers: { "content-type": "application/json" },
  });
  const out = await lines(await streamFromBackend({ agent: kural, messages: [] }));
  assert.deepEqual(out, [{ error: "yazhi-api answered 400: model gemini is not served here" }]);
});

test("a session yazhi-api rejects asks the person to sign in again", async () => {
  answer(JSON.stringify({ error: { code: "unauthenticated", message: "token revoked" } }), {
    status: 401,
    headers: { "content-type": "application/json" },
  });
  const out = await lines(
    await streamFromBackend({ agent: { ...kural, id: "guru" }, messages: [], sessionToken: "dead-jwt" })
  );
  assert.equal(calls.length, 1);
  assert.equal(out.length, 1);
  assert.match(out[0].error, /^Sign in to Yazhi Circle/);
});

test("a refused session is handed back so the route can drop it; nothing else is", async () => {
  const refusal = JSON.stringify({ error: { code: "unauthenticated", message: "token revoked" } });
  const run = async (agent, status, sessionToken) => {
    let dropped = 0;
    answer(refusal, { status, headers: { "content-type": "application/json" } });
    await lines(
      await streamFromBackend({ agent, messages: [], sessionToken, onSessionRejected: () => void (dropped += 1) })
    );
    return dropped;
  };
  assert.equal(await run({ ...kural, id: "guru" }, 401, "dead-jwt"), 1);
  assert.equal(await run({ ...kural, id: "nyaya" }, 403, "jwt"), 0, "a 403 is not a dead session");
  assert.equal(await run(kural, 401, "jwt"), 0, "the shared key failing is not the person's session");
});

test("a dropped connection is an error line, never a quiet done", async () => {
  answer(`data: ${JSON.stringify({ choices: [{ delta: { content: "பாதி" } }] })}\n\n`);
  const out = await lines(await streamFromBackend({ agent: kural, messages: [] }));
  assert.equal(out[0].text, "பாதி");
  assert.ok(out.at(-1).error, "the last line is an error");
  assert.equal(out.some((line) => line.done), false);
});

test("a keepalive-only read does not stall the stream", async () => {
  // yazhi-api sends `: keepalive` comments while an agent thinks. A read that
  // yields no event must not leave the browser's stream waiting forever.
  const enc = new TextEncoder();
  const parts = [
    ": keepalive\n\n",
    ": keepalive\n\n",
    `data: ${JSON.stringify({ choices: [{ delta: { content: "ok" } }] })}\n\n`,
    "data: [DONE]\n\n",
  ];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    const body = new ReadableStream({
      pull(c) {
        const next = parts.shift();
        if (next === undefined) c.close();
        else c.enqueue(enc.encode(next));
      },
    });
    return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
  };
  const stream = await streamFromBackend({ agent: kural, messages: [{ role: "user", content: "hi" }] });
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("stream stalled")), 1000).unref?.());
  const hold = setTimeout(() => {}, 1500);
  try {
    const out = await Promise.race([lines(stream), timeout]);
    assert.deepEqual(out.filter((c) => "text" in c), [{ text: "ok" }]);
    assert.deepEqual(out.at(-1), { done: true });
  } finally {
    clearTimeout(hold);
  }
});
