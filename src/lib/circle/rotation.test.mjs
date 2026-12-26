// Refresh-token rotation: one refresh per token, no sign-out on a lost race.
// Pure; runs with node --test alone.  npm run test:chat-bridge
import { test } from "node:test";
import assert from "node:assert/strict";
import { ROTATION_GRACE_MS, createRotator } from "./rotation.ts";

class Rejected extends Error {}

/** A fake Circle: each refresh token works once, like the real one. */
function fakeCircle() {
  const used = new Set();
  let n = 0;
  const calls = [];
  return {
    calls,
    async refresh(token) {
      calls.push(token);
      await new Promise((r) => setTimeout(r, 5));
      if (used.has(token)) throw new Rejected("refresh token already used");
      used.add(token);
      n += 1;
      return { accessToken: `at-${n}`, refreshToken: `rt-${n}` };
    },
  };
}

const isRejected = (err) => err instanceof Rejected;

test("two requests with one refresh token share one refresh and both get the new pair", async () => {
  const circle = fakeCircle();
  const rotate = createRotator({ refresh: circle.refresh, isRejected, graceMs: 50 });
  const [a, b] = await Promise.all([rotate("rt-0"), rotate("rt-0")]);
  assert.equal(circle.calls.length, 1, "Circle sees the single-use token once");
  assert.deepEqual(a, { accessToken: "at-1", refreshToken: "rt-1" });
  assert.deepEqual(b, a, "the second request is not refused, so nobody is signed out");
});

test("a request a moment late still joins the finished refresh", async () => {
  const circle = fakeCircle();
  const rotate = createRotator({ refresh: circle.refresh, isRejected, graceMs: 50 });
  const first = await rotate("rt-0");
  const late = await rotate("rt-0");
  assert.equal(circle.calls.length, 1);
  assert.deepEqual(late, first);
});

test("after the grace period the old token goes to Circle again, and a refusal is null", async () => {
  const circle = fakeCircle();
  const rotate = createRotator({ refresh: circle.refresh, isRejected, graceMs: 10 });
  await rotate("rt-0");
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(await rotate("rt-0"), null);
  assert.equal(circle.calls.length, 2);
});

test("a refusal is not cached, and any other failure is thrown", async () => {
  let calls = 0;
  const rotate = createRotator({
    refresh: async () => {
      calls += 1;
      throw calls === 1 ? new Rejected("no") : new Error("Circle is unreachable");
    },
    isRejected,
  });
  assert.equal(await rotate("rt-x"), null);
  await assert.rejects(rotate("rt-x"), /unreachable/);
  assert.equal(calls, 2);
});

test("the grace window stays a few seconds, so an old refresh token can't be replayed for long", () => {
  assert.ok(ROTATION_GRACE_MS <= 5_000);
});

test("signing out ends the grace window at once", async () => {
  const circle = fakeCircle();
  const rotate = createRotator({ refresh: circle.refresh, isRejected, graceMs: 1_000 });
  await rotate("rt-0");
  await rotate.forget("rt-0");
  assert.equal(await rotate("rt-0"), null, "the old token no longer mints the new pair");
  assert.equal(circle.calls.length, 2);
});
