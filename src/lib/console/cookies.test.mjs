/** Cookie primitive tests — sealing, tampering, legacy cookies, CSRF shape. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  ADMIN_COOKIE, CSRF_COOKIE, CSRF_HEADER, KEY_COOKIE, equal, newCsrf, sign, unsign,
} from "./cookies.ts";

// Resolved lazily by cookies.ts, so setting it here is enough. Fixed so the
// legacy-v1 fixture below can be signed with the same key.
const SECRET = "test-secret-for-console-cookies";
process.env.YAZHI_CONSOLE_SECRET = SECRET;

test("sign/unsign round-trips a sealed v2 cookie", () => {
  const token = sign({ apiKey: "yazh_example" });
  assert.deepEqual(unsign(token), { apiKey: "yazh_example" });
  assert.equal(token.startsWith("v2."), true);
  assert.equal(token.split(".").length, 4);
});

test("the sealed cookie does not carry the plaintext", () => {
  const token = sign({ apiKey: "yazh_example" });
  assert.equal(token.includes("yazh_example"), false);
  assert.equal(Buffer.from(token.split(".")[2], "base64url").toString("utf8").includes("yazh_example"), false);
});

test("tampering with any part of a v2 cookie is rejected", () => {
  const [version, iv, body, tag] = sign({ adminToken: "t" }).split(".");
  // Flip the first byte, not the last: trailing base64 bits can pad to the
  // same bytes, which would make a "tampered" token valid again by accident.
  const flip = (s) => `${s[0] === "A" ? "B" : "A"}${s.slice(1)}`;
  for (const bad of [
    [version, flip(iv), body, tag],
    [version, iv, flip(body), tag],
    [version, iv, body, flip(tag)],
    ["v3", iv, body, tag],
  ]) {
    assert.equal(unsign(bad.join(".")), null);
  }
});

test("a legacy v1 signed-only cookie still signs a caller in", () => {
  // v1 = base64url(JSON) + "." + HMAC, the shape shipped before sealing.
  const payload = Buffer.from(JSON.stringify({ apiKey: "old" }), "utf8").toString("base64url");
  const signature = createHmac("sha256", SECRET).update(payload).digest("base64url");
  assert.deepEqual(unsign(`v1.${payload}.${signature}`), { apiKey: "old" });
  assert.deepEqual(unsign(`v1.${payload}.${signature.slice(0, -1)}A`), null);
});

test("junk never verifies", () => {
  for (const bad of [undefined, "", "nope", "v1.only", "v2.a.b", "v2.a.b.c.d"]) {
    assert.equal(unsign(bad), null);
  }
});

test("production refuses to seal with no configured secret", () => {
  const saved = { secret: process.env.YAZHI_CONSOLE_SECRET, env: process.env.NODE_ENV };
  delete process.env.YAZHI_CONSOLE_SECRET;
  process.env.NODE_ENV = "production";
  try {
    assert.throws(() => sign({ apiKey: "x" }), /YAZHI_CONSOLE_SECRET is required in production/);
    assert.equal(unsign("v2.aaa.bbb.ccc"), null, "and it fails closed on read too");
  } finally {
    process.env.YAZHI_CONSOLE_SECRET = saved.secret;
    if (saved.env === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = saved.env;
  }
});

test("newCsrf is a URL-safe 32-character token", () => {
  assert.match(newCsrf(), /^[A-Za-z0-9_-]{32}$/);
});

test("equal is safe on a mismatch", () => {
  assert.equal(equal("abc", "abc"), true);
  assert.equal(equal("abc", "abd"), false);
  assert.equal(equal("abc", "abcd"), false);
});

test("cookie names and the CSRF header are stable", () => {
  assert.deepEqual(
    [KEY_COOKIE, ADMIN_COOKIE, CSRF_COOKIE, CSRF_HEADER],
    ["yz_console_key", "yz_console_admin", "yz_console_csrf", "x-yazhi-csrf"]
  );
});
