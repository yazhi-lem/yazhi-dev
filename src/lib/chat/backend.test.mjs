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

test("guru reaches yazhi-api as vaathi; no language means no header", async () => {
  answer(sse);
  await lines(await streamFromBackend({ agent: { ...kural, id: "guru" }, messages: [] }));
  assert.deepEqual(JSON.parse(calls[0].options.body).metadata, { agent: "vaathi" });
  assert.equal("x-yazhi-language" in calls[0].options.headers, false);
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

test("a dropped connection is an error line, never a quiet done", async () => {
  answer(`data: ${JSON.stringify({ choices: [{ delta: { content: "பாதி" } }] })}\n\n`);
  const out = await lines(await streamFromBackend({ agent: kural, messages: [] }));
  assert.equal(out[0].text, "பாதி");
  assert.ok(out.at(-1).error, "the last line is an error");
  assert.equal(out.some((line) => line.done), false);
});
