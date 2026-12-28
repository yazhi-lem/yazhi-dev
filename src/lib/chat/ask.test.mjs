// The workspace Ask screens' live call: what it sends to /api/chat and how
// each failure reads. fetch is stubbed; no server, no network.
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { askAgent, outcomeForError } from "./ask.ts";
import { SIGN_IN_REQUIRED_MESSAGE } from "./bridge.ts";

const realFetch = globalThis.fetch;
let calls = [];

afterEach(() => {
  globalThis.fetch = realFetch;
  calls = [];
});

function reply(lines, init = {}) {
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    const body = lines.map((line) => JSON.stringify(line) + "\n").join("");
    return new Response(body, { status: 200, ...init });
  };
}

test("one question goes to /api/chat for that agent, and the text streams back", async () => {
  reply([{ agent: "guru" }, { text: "ஒளிச்சேர்க்கை " }, { text: "(பக்கம் 94)." }, { done: true }]);
  const seen = [];

  const outcome = await askAgent({ agentId: "guru", question: "ஒளிச்சேர்க்கை?", onText: (t) => seen.push(t) });

  assert.equal(calls[0].url, "/api/chat");
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    agentId: "guru",
    messages: [{ role: "user", content: "ஒளிச்சேர்க்கை?" }],
  });
  assert.deepEqual(outcome, { kind: "answer", text: "ஒளிச்சேர்க்கை (பக்கம் 94)." });
  assert.deepEqual(seen, ["ஒளிச்சேர்க்கை ", "ஒளிச்சேர்க்கை (பக்கம் 94)."]);
});

test("the screen's language goes with the question when there is one", async () => {
  reply([{ text: "Photosynthesis (page 94)." }]);

  await askAgent({ agentId: "guru", question: "Photosynthesis?", language: "en" });

  assert.deepEqual(JSON.parse(calls[0].options.body), {
    agentId: "guru",
    messages: [{ role: "user", content: "Photosynthesis?" }],
    language: "en",
  });
});

test("the sign-in refusal is its own outcome, not an error sentence", async () => {
  reply([{ error: SIGN_IN_REQUIRED_MESSAGE }]);
  assert.deepEqual(await askAgent({ agentId: "nyaya", question: "q" }), { kind: "sign-in" });
});

test("any other stream error keeps the server's sentence", async () => {
  reply([{ text: "partial" }, { error: "yazhi-api is unreachable right now — try again shortly." }]);
  assert.deepEqual(await askAgent({ agentId: "nyaya", question: "q" }), {
    kind: "error",
    message: "yazhi-api is unreachable right now — try again shortly.",
  });
});

test("an HTTP refusal reads its JSON error", async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ error: "Circle is unreachable right now." }), { status: 502 });
  assert.deepEqual(await askAgent({ agentId: "guru", question: "q" }), {
    kind: "error",
    message: "Circle is unreachable right now.",
  });
});

test("an empty answer is an error, never a blank bubble", async () => {
  reply([{ done: true }]);
  assert.equal((await askAgent({ agentId: "guru", question: "q" })).kind, "error");
});

test("an abort is rethrown so the screen can drop the turn", async () => {
  globalThis.fetch = async () => {
    throw Object.assign(new Error("aborted"), { name: "AbortError" });
  };
  await assert.rejects(askAgent({ agentId: "guru", question: "q" }), { name: "AbortError" });
});

test("outcomeForError only treats the exact sign-in sentence as sign-in", () => {
  assert.deepEqual(outcomeForError(SIGN_IN_REQUIRED_MESSAGE), { kind: "sign-in" });
  assert.equal(outcomeForError("Sign in later").kind, "error");
});

test("an error line lets go of the response body", async () => {
  let cancelled = false;
  globalThis.fetch = async () => {
    const enc = new TextEncoder();
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(enc.encode(JSON.stringify({ error: "Circle is unreachable right now." }) + "\n"));
        // left open: a server that keeps the connection after its error line
      },
      cancel() {
        cancelled = true;
      },
    });
    return new Response(body, { status: 200 });
  };
  assert.equal((await askAgent({ agentId: "guru", question: "q" })).kind, "error");
  assert.equal(cancelled, true);
});
