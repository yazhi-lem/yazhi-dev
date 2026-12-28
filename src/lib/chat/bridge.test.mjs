// Yazhi Bridge client contract, against yazhi-api's
// docs/api/chat-completions-streaming.md. Runs with node --test alone.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BRIDGE_AGENT_IDS,
  CIRCLE_AGENT_IDS,
  bridgeCredential,
  CUT_OFF_MESSAGE,
  bridgeAgentFor,
  createSseDecoder,
  describeUpstreamError,
  upstreamFailure,
  SIGN_IN_REQUIRED_MESSAGE,
  answerLanguage,
} from "./bridge.ts";

const chunk = (delta, extra = {}) =>
  `data: ${JSON.stringify({
    id: "run_r1",
    object: "chat.completion.chunk",
    choices: [{ index: 0, delta, finish_reason: null }],
    ...extra,
  })}\n\n`;

function decodeAll(parts) {
  const sse = createSseDecoder();
  const events = [];
  for (const part of parts) events.push(...sse.push(part));
  events.push(...sse.end());
  return events;
}

test("the MVP agents map to yazhi-api agent ids", () => {
  assert.equal(bridgeAgentFor("kural"), "kural");
  assert.equal(bridgeAgentFor("nyaya"), "nyaya");
  assert.equal(bridgeAgentFor("guru"), "guru");
  assert.equal(bridgeAgentFor("pulavar"), "avai");
  assert.equal(bridgeAgentFor("annachi"), "annachi");
});

test("guest agents and prototype keys never become yazhi-api agents", () => {
  assert.equal(bridgeAgentFor("yazh-guide"), undefined);
  assert.equal(bridgeAgentFor("toString"), undefined);
  assert.equal(bridgeAgentFor("__proto__"), undefined);
  assert.ok(Object.isFrozen(BRIDGE_AGENT_IDS));
});

test("a happy stream yields the agent, the text, then done", () => {
  const events = decodeAll([
    ": keepalive\n\n",
    chunk({ role: "assistant", content: "" }, {
      yazhi: { run_id: "r1", agent: "nyaya", streaming_mode: "buffered" },
    }),
    chunk({ content: "வண" }),
    chunk({ content: "க்கம்" }),
    `data: ${JSON.stringify({ choices: [{ index: 0, delta: {}, finish_reason: "stop" }] })}\n\n`,
    "data: [DONE]\n\n",
  ]);
  assert.deepEqual(events, [
    { kind: "agent", agent: "nyaya", runId: "r1" },
    { kind: "text", text: "வண" },
    { kind: "text", text: "க்கம்" },
    { kind: "done" },
  ]);
});

test("frames split across reads and CRLF line ends still decode", () => {
  const whole = chunk({ content: "யாழ்" }).replace(/\n/g, "\r\n") + "data: [DONE]\r\n\r\n";
  const bytes = [...whole];
  const events = decodeAll(bytes);
  assert.deepEqual(events, [{ kind: "text", text: "யாழ்" }, { kind: "done" }]);
});

test("a mid-stream error event is a failure and nothing after it counts", () => {
  const events = decodeAll([
    chunk({ content: "partial" }),
    'event: error\ndata: {"error":{"code":"pii_blocked","message":"response withheld","retryable":false,"ref":"abc123"},"finish_reason":"error"}\n\n',
    chunk({ content: "never shown" }),
  ]);
  assert.deepEqual(events, [
    { kind: "text", text: "partial" },
    { kind: "error", message: "response withheld (ref abc123)" },
  ]);
});

test("a stream that ends without [DONE] is cut off, not complete", () => {
  const events = decodeAll([chunk({ content: "half an ans" })]);
  assert.deepEqual(events, [
    { kind: "text", text: "half an ans" },
    { kind: "error", message: CUT_OFF_MESSAGE },
  ]);
});

test("an unterminated final frame is still read before the cut-off", () => {
  const events = decodeAll([chunk({ content: "a" }), "data: [DONE]"]);
  assert.deepEqual(events, [{ kind: "text", text: "a" }, { kind: "done" }]);
});

test("the edge's JSON error body becomes a readable sentence", () => {
  assert.equal(
    describeUpstreamError(
      400,
      JSON.stringify({ error: { code: "unsupported_agent", message: "call QueryAgent so the draft is stored" } })
    ),
    "yazhi-api answered 400: call QueryAgent so the draft is stored"
  );
  assert.equal(
    describeUpstreamError(500, JSON.stringify({ error: { code: "internal_error", message: "", ref: "9f2c" } })),
    "yazhi-api answered 500: internal_error (ref 9f2c)"
  );
  assert.equal(describeUpstreamError(502, "Bad Gateway"), "yazhi-api answered 502: Bad Gateway");
  assert.equal(describeUpstreamError(503, ""), "yazhi-api answered 503");
});

test("a Circle agent takes the person's session and never the shared key", () => {
  assert.deepEqual(bridgeCredential({ agentId: "guru", sessionToken: "jwt", serviceKey: "k" }), { bearer: "jwt" });
  assert.deepEqual(bridgeCredential({ agentId: "nyaya", sessionToken: null, serviceKey: "k" }), {
    signInRequired: true,
  });
});

test("every other agent keeps the server key", () => {
  assert.deepEqual(bridgeCredential({ agentId: "kural", sessionToken: "jwt", serviceKey: "k" }), { bearer: "k" });
  assert.deepEqual(bridgeCredential({ agentId: undefined, serviceKey: "k" }), { bearer: "k" });
  assert.deepEqual(bridgeCredential({ agentId: "kural" }), {});
});

test("the Circle agents are exactly the ones yazhi-api enables on the yazhi-dev app", () => {
  assert.deepEqual([...CIRCLE_AGENT_IDS].sort(), ["guru", "nyaya"]);
});

test("a rejected session is a sign-in for a Circle agent, not an outage", () => {
  const body = JSON.stringify({ error: { code: "unauthenticated", message: "token revoked" } });
  assert.equal(upstreamFailure({ status: 401, bodyText: body, agentId: "guru" }), SIGN_IN_REQUIRED_MESSAGE);
  assert.equal(upstreamFailure({ status: 401, bodyText: body, agentId: "nyaya" }), SIGN_IN_REQUIRED_MESSAGE);
  // Signed in but not allowed: signing in again would not help.
  assert.equal(
    upstreamFailure({ status: 403, bodyText: body, agentId: "guru" }),
    "yazhi-api answered 403: token revoked"
  );
  // The shared key failing is the site's problem, never the person's sign-in.
  assert.equal(
    upstreamFailure({ status: 401, bodyText: body, agentId: "kural" }),
    "yazhi-api answered 401: token revoked"
  );
  assert.equal(upstreamFailure({ status: 401, bodyText: "", agentId: undefined }), "yazhi-api answered 401");
});

test("the Ask screen's language wins when yazhi-api answers in it", () => {
  assert.equal(answerLanguage("en", "ta"), "en");
  assert.equal(answerLanguage("ta", undefined), "ta");
  assert.equal(answerLanguage("hi", "en"), "hi");
});

test("an unsupported or missing screen language falls back to the cookie", () => {
  assert.equal(answerLanguage("te", "ta"), "ta", "Telugu is not a yazhi-api answer language yet");
  assert.equal(answerLanguage(undefined, "en"), "en");
  assert.equal(answerLanguage({ toString: () => "en" }, undefined), undefined, "only a plain string is read");
  assert.equal(answerLanguage("fr", undefined), undefined);
});
