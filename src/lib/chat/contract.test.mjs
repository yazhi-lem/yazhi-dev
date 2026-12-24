// The Bridge's consumer contract: yazhi-dev's chat client, run against the
// /v1/chat/completions answers that yazhi-api captured from its real handler
// (yazhi-api endpoints/contract/fixtures, #684/#800). The copies live in
// ./contract/; see ./contract/README.md for where they came from and how to
// refresh them. fetch is stubbed; no server, no network, no install.
import { test, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const fixture = (name) => JSON.parse(readFileSync(new URL(`./contract/${name}.json`, import.meta.url), "utf8"));

const streamOk = fixture("stream_success");
const noBearer = fixture("no_bearer_401");
const badModel = fixture("unsupported_model_400");

let bridge;
let streamCompletion;
let sent = [];
const realFetch = globalThis.fetch;

before(async () => {
  process.env.YAZHI_API_URL = "http://api.test";
  process.env.YAZHI_API_KEY = "test-app-key";
  bridge = await import("./bridge.ts");
  ({ streamCompletion } = await import("./backend.ts"));
});

afterEach(() => {
  globalThis.fetch = realFetch;
  sent = [];
});

/** The wire form of a captured stream: each frame as `data:`, then [DONE]
    (yazhi-api's harness records frames with the terminator removed). */
function wire(record) {
  return record.response.frames.map((f) => `data: ${JSON.stringify(f)}\n\n`).join("") + "data: [DONE]\n\n";
}

function answerWith(record, body) {
  globalThis.fetch = async (url, init) => {
    sent.push({ url, body: JSON.parse(init.body) });
    return new Response(body, {
      status: record.response.status,
      headers: { "content-type": record.response.content_type },
    });
  };
}

async function ndjson(stream) {
  const text = await new Response(stream).text();
  return text.trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
}

const turn = { model: "yazhi", systemPrompt: "You are Yazhi.", messages: [{ role: "user", content: "vanakkam" }] };

test("every copied fixture is a capture from yazhi-api, not hand-written", () => {
  const names = readdirSync(new URL("./contract/", import.meta.url)).filter((n) => n.endsWith(".json"));
  assert.ok(names.length >= 4, "expected the four captured fixtures");
  for (const name of names) {
    const record = JSON.parse(readFileSync(new URL(`./contract/${name}`, import.meta.url), "utf8"));
    assert.equal(record.provenance.route, "/v1/chat/completions", name);
    assert.match(record.provenance.captured_by, /capture_chat_contract\.py/, name);
  }
});

test("the captured stream decodes to who answered, the text, and done", () => {
  const sse = bridge.createSseDecoder();
  const events = [...sse.push(wire(streamOk)), ...sse.end()];

  const first = streamOk.response.frames[0].yazhi;
  assert.deepEqual(events, [
    { kind: "agent", agent: first.agent, runId: first.run_id },
    { kind: "text", text: "vanakkam" },
    { kind: "done" },
  ]);
});

test("the captured stream decodes the same when it arrives a byte at a time", () => {
  const sse = bridge.createSseDecoder();
  const events = [];
  for (const ch of wire(streamOk)) events.push(...sse.push(ch));
  events.push(...sse.end());
  assert.deepEqual(
    events.map((e) => e.kind),
    ["agent", "text", "done"]
  );
});

test("/chat re-streams the captured answer as the NDJSON the page reads", async () => {
  answerWith(streamOk, wire(streamOk));
  const out = await ndjson(await streamCompletion(turn));

  assert.deepEqual(out, [{ agent: "yazhi" }, { text: "vanakkam" }, { done: true }]);
});

test("what /chat sends carries every field the captured request had", async () => {
  answerWith(streamOk, wire(streamOk));
  await ndjson(await streamCompletion(turn));

  const body = sent[0].body;
  for (const key of Object.keys(streamOk.request)) assert.ok(key in body, `request is missing ${key}`);
  assert.equal(body.stream, streamOk.request.stream);
  assert.equal(sent[0].url, "http://api.test/v1/chat/completions");
});

test("the captured 401 and 400 bodies become one readable sentence", () => {
  assert.equal(
    bridge.describeUpstreamError(401, JSON.stringify(noBearer.response.body)),
    `yazhi-api answered 401: ${noBearer.response.body.error.message}`
  );
  assert.equal(
    bridge.describeUpstreamError(400, JSON.stringify(badModel.response.body)),
    `yazhi-api answered 400: ${badModel.response.body.error.message}`
  );
});

test("a captured refusal reaches the page as one error line, then nothing", async () => {
  answerWith(badModel, JSON.stringify(badModel.response.body));
  const out = await ndjson(await streamCompletion({ ...turn, model: badModel.request.model }));

  assert.equal(out.length, 1);
  assert.match(out[0].error, /unsupported model/);
});
