// Guru's revision list and Group IV marks.  npm run test:guru-study
import { test } from "node:test";
import assert from "node:assert/strict";
import { due, dueQuestions, isMissed, keepKnown, localDay, mark, plusDays } from "./revision.ts";
import { GROUP_IV, standing } from "./exam-scheme.ts";

const D = "2026-12-30";

test("only a missed question enters the list, due the same day", () => {
  assert.deepEqual(mark([], "q1", true, D), []);
  assert.deepEqual(due(mark([], "q1", false, D), D), ["q1"]);
});

test("a missed question returns after 1, 3 and 7 days, then retires", () => {
  let list = mark([], "q1", false, D);
  let day = D;
  for (const gap of [1, 3, 7]) {
    list = mark(list, "q1", true, day);
    assert.deepEqual(due(list, plusDays(day, gap - 1)), []);
    day = plusDays(day, gap);
    assert.deepEqual(due(list, day), ["q1"]);
  }
  assert.deepEqual(mark(list, "q1", true, day), []);
});

test("a miss starts it over; answering early does not move it forward", () => {
  const list = mark(mark([], "q1", false, D), "q1", true, D);
  assert.deepEqual(mark(list, "q1", true, D), list);
  assert.deepEqual(mark(list, "q1", false, D), [{ id: "q1", streak: 0, due: D }]);
});

test("longest overdue first, across a year end", () => {
  const list = [{ id: "new", streak: 0, due: "2027-01-02" }, { id: "old", streak: 1, due: "2026-12-29" }];
  assert.deepEqual(due(list, "2027-01-02"), ["old", "new"]);
  assert.equal(plusDays("2026-12-31", 1), "2027-01-01");
  assert.equal(localDay(new Date(2027, 0, 5, 0, 30)), "2027-01-05");
});

test("the scheme adds up to 200 questions and 300 marks", () => {
  const { a, b, c } = GROUP_IV.parts;
  assert.equal(a + b + c, 200);
  assert.equal(standing({ a, b, c }).total, 300);
});

test("39 right in Tamil means Parts B and C are not evaluated", () => {
  const s = standing({ a: 39, b: 75, c: 25 });
  assert.deepEqual([s.counted, s.total, s.qualifies, s.moreInPartA], [false, 58.5, false, 1]);
});

test("40 right in Tamil clears the gate; 60 right overall reaches the minimum", () => {
  assert.equal(standing({ a: 40, b: 0, c: 0 }).counted, true);
  assert.deepEqual([standing({ a: 40, b: 19, c: 0 }).qualifies, standing({ a: 40, b: 19, c: 0 }).moreOverall], [false, 1]);
  assert.equal(standing({ a: 40, b: 20, c: 0 }).qualifies, true);
});

test("impossible counts are held to the paper's limits", () => {
  assert.equal(standing({ a: 500, b: -3, c: Number.NaN }).total, 150);
});

test("below the Part A gate, the overall gap is measured against what counts", () => {
  // 39 right in Part A is 58.5 marks; B and C are not evaluated, so 90 is
  // still 21 right answers away, not 0.
  const s = standing({ a: 39, b: 75, c: 25 });
  assert.deepEqual([s.qualifies, s.moreOverall], [false, 21]);
});

test("a question dropped from the set leaves the missed list", () => {
  const known = (id) => id !== "gone";
  const list = [
    { id: "gone", streak: 0, due: D },
    { id: "q1", streak: 0, due: D },
  ];
  assert.deepEqual(keepKnown(list, known), [{ id: "q1", streak: 0, due: D }]);
  assert.equal(keepKnown([list[1]], known).length, 1);
  assert.deepEqual(dueQuestions(list, D, known), ["q1"]);
});

test("a malformed stored entry is dropped, never thrown on", () => {
  const known = () => true;
  const good = { id: "q1", streak: 1, due: D };
  const list = [
    good,
    { id: "q2", streak: 0, due: "not-a-day" },
    { id: "q3", streak: 0, due: "2026-02-31" },
    { id: "q4", streak: 0, due: null },
    { id: "q5", streak: 9, due: D },
    null,
    "q6",
  ];
  assert.deepEqual(keepKnown(list, known), [good]);
  assert.deepEqual(due(list, D), ["q1"]);
  assert.deepEqual(keepKnown({ not: "a list" }, known), []);
  assert.equal(isMissed(good), true);
  // Marking a broken entry right starts it fresh rather than reading its date.
  assert.doesNotThrow(() => mark([{ id: "q2", streak: 0, due: "bad" }], "q2", true, D));
});

test("plusDays refuses a day that is not a calendar day", () => {
  assert.throws(() => plusDays("2026-13-01", 1), RangeError);
  assert.equal(plusDays("2026-12-31", 1), "2027-01-01");
});
