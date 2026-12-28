// The Ask screens never call a person signed out when the check only failed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { answersFromSamples, askModeFor, streamingAnswer, withoutLiveTurns } from "./ask-mode.ts";

test("each session state has its own mode", () => {
  assert.equal(askModeFor("loading"), "checking");
  assert.equal(askModeFor("signed-in"), "live");
  assert.equal(askModeFor("signed-out"), "sample");
  assert.equal(askModeFor("error"), "unavailable", "a failed check is not a sign-out");
});

test("samples are marked as samples whenever they are what the screen shows", () => {
  assert.equal(answersFromSamples("sample"), true);
  assert.equal(answersFromSamples("unavailable"), true);
  assert.equal(answersFromSamples("live"), false);
  assert.equal(answersFromSamples("checking"), false);
});

test("live answers leave the thread, sample answers stay", () => {
  const sample = { id: "a", result: {} };
  const answer = { id: "b", live: { text: "Section 138" } };
  const failed = { id: "c", live: { text: "", failed: "Sign in again" } };
  assert.deepEqual(withoutLiveTurns([sample, answer, failed]), [sample]);
  const kept = [sample];
  assert.equal(withoutLiveTurns(kept), kept, "nothing to drop keeps the same array");
});

test("an answer counts as streaming only until it is complete", () => {
  assert.equal(streamingAnswer([{ live: { text: "Sec", streaming: true } }]), true);
  assert.equal(streamingAnswer([{ live: { text: "Section 138." } }]), false);
  assert.equal(streamingAnswer([{ result: {} }]), false);
});
