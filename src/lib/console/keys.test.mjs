/** API-key catalog tests — no channel, no secrets. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { ConsoleError } from "./error.ts";
import { toIssuable } from "./keys.ts";

test("toIssuable maps issuable domains and unavailable reasons", () => {
  const catalog = toIssuable({
    domains: [{ domain: "legal", roles: ["legal.admin", "legal.user"] }],
    unavailable_domains: [{ domain: "core", reason: "CHECK constraint" }],
  });
  assert.deepEqual(catalog.domains[0], { domain: "legal", roles: ["legal.admin", "legal.user"] });
  assert.deepEqual(catalog.unavailableDomains[0], { domain: "core", reason: "CHECK constraint" });
});

test("toIssuable defaults missing arrays when the shape is present", () => {
  const catalog = toIssuable({ domains: [] });
  assert.deepEqual(catalog.domains, []);
  assert.deepEqual(catalog.unavailableDomains, []);
});

test("toIssuable fails closed on an empty object, unlike a broken but shaped response", () => {
  assert.throws(
    () => toIssuable({}),
    (err) => err instanceof ConsoleError && err.status === 502 && err.code === "internal"
  );
  const catalog = toIssuable({ unavailable_domains: [{ domain: "core", reason: "x" }] });
  assert.deepEqual(catalog.domains, []);
});

test("toIssuable fails closed on a missing top-level object", () => {
  assert.throws(
    () => toIssuable(null),
    (err) => err instanceof ConsoleError && err.status === 502 && err.code === "internal"
  );
});

test("the catalog never carries key material", () => {
  const raw = {
    domains: [{ domain: "legal", roles: ["legal.admin"], api_key: "yzk-leak", key_hash: "leak" }],
    unavailable_domains: [],
  };
  const json = JSON.stringify(toIssuable(raw));
  assert.equal(json.includes("yzk-leak"), false);
  assert.equal(json.includes("key_hash"), false);
  assert.equal(json.includes("api_key"), false);
});
