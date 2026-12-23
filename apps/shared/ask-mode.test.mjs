// The Ask screens never call a person signed out when the check only failed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { answersFromSamples, askModeFor } from "./ask-mode.ts";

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
