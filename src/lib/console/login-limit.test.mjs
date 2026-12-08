import { test } from "node:test";
import assert from "node:assert/strict";
import { LoginLimiter } from "./login-limit.ts";

const clock = (start = 1_000_000) => {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
};

test("allows attempts under the limit, then blocks", () => {
  const c = clock();
  const limiter = new LoginLimiter(3, 60_000, c.now);
  assert.equal(limiter.blockedFor("a"), 0);
  limiter.fail("a");
  limiter.fail("a");
  assert.equal(limiter.blockedFor("a"), 0);
  limiter.fail("a");
  assert.ok(limiter.blockedFor("a") > 0, "third failure blocks");
});

test("a blocked key reports the remaining window, not a magic number", () => {
  const c = clock();
  const limiter = new LoginLimiter(1, 60_000, c.now);
  limiter.fail("a");
  c.advance(50_000);
  assert.equal(limiter.blockedFor("a"), 10);
});

test("the window slides: old failures stop counting", () => {
  const c = clock();
  const limiter = new LoginLimiter(2, 60_000, c.now);
  limiter.fail("a");
  c.advance(30_000);
  limiter.fail("a");
  assert.ok(limiter.blockedFor("a") > 0);
  c.advance(30_001);
  assert.equal(limiter.blockedFor("a"), 0, "first failure aged out");
});

test("keys are independent", () => {
  const c = clock();
  const limiter = new LoginLimiter(1, 60_000, c.now);
  limiter.fail("a");
  assert.equal(limiter.blockedFor("b"), 0);
});

test("a successful sign-in clears the key", () => {
  const c = clock();
  const limiter = new LoginLimiter(1, 60_000, c.now);
  limiter.fail("a");
  limiter.clear("a");
  assert.equal(limiter.blockedFor("a"), 0);
});

test("the map cannot grow without bound", () => {
  const c = clock();
  const limiter = new LoginLimiter(1, 60_000, c.now);
  for (let i = 0; i < 10_050; i += 1) limiter.fail(`k${i}`);
  assert.ok(limiter.size <= 10_000, `size ${limiter.size} stays bounded`);
  // An aged-out key stops blocking, even before the map is pruned.
  c.advance(60_001);
  assert.equal(limiter.blockedFor("k9999"), 0);
  limiter.fail("fresh");
  assert.ok(limiter.size <= 10_000, `size ${limiter.size} still bounded`);
});
