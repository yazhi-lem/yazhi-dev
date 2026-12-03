/** Cookie primitive tests — signing, tampering, CSRF shape. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_COOKIE, CSRF_COOKIE, CSRF_HEADER, KEY_COOKIE, equal, newCsrf, sign, unsign,
} from "./cookies.ts";
test("sign/unsign round-trips and rejects tampering", () => {
  const token = sign({ apiKey: "yazh_example" });
  assert.deepEqual(unsign(token), { apiKey: "yazh_example" });
  const [v, p, sig] = token.split(".");
  assert.equal(unsign(`${v}.${p}.${sig.slice(0, -1)}A`), null);
  for (const bad of [undefined, "", "nope", "v1.only", "v2.a.b"]) assert.equal(unsign(bad), null);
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
