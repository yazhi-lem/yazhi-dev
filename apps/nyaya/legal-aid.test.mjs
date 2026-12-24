// Nyaya's free-legal-aid check and contacts.  npm run test:nyaya
import { test } from "node:test";
import assert from "node:assert/strict";
import { AID_CATEGORIES, AID_CONTACTS, INCOME_LIMIT_INR, checkAid } from "./legal-aid.ts";

const none = AID_CATEGORIES.map(() => false);

test("every s.12 category (a) to (g) is asked, in order", () => {
  assert.deepEqual(AID_CATEGORIES.map((c) => c.clause), ["a", "b", "c", "d", "e", "f", "g"].map((x) => `s.12(${x})`));
});

test("any one category is enough, whatever the state or income", () => {
  AID_CATEGORIES.forEach((c, i) => {
    const answers = none.map((_, j) => i === j);
    assert.deepEqual(checkAid(answers, "other", false), { verdict: "may-qualify", clauses: [c.clause] });
  });
});

test("income counts only where the state's limit is known", () => {
  assert.deepEqual(checkAid(none, "tn", true), { verdict: "may-qualify", clauses: ["s.12(h)"] });
  assert.equal(checkAid(none, "other", true).verdict, "ask");
});

test("nobody is told a flat no", () => {
  assert.deepEqual(checkAid(none, "ts", false), { verdict: "ask", clauses: [] });
});

test("income limits are the ones copied from yazhi-api agents/nyaya/eligibility.py at ccd47b5", () => {
  assert.deepEqual(INCOME_LIMIT_INR, { tn: 300_000, ts: 100_000 });
});

test("each contact has a number to call and an official source, no placeholder", () => {
  for (const c of AID_CONTACTS) {
    assert.ok(c.phones.length > 0, c.id);
    assert.match(c.source, /^https:\/\/[a-z.]+\.gov\.in\//);
    assert.ok(!JSON.stringify(c).includes("["+"Contact"), c.id);
  }
});
