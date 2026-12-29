// Nyaya's cheque dates and notice draft.  npm run test:nyaya
import { test } from "node:test";
import assert from "node:assert/strict";
import { NO_FACTS, addDays, addMonth, chequeDates, daysBetween, draftNotice, isDay, missingFacts, rupees } from "./cheque.ts";

const FACTS = {
  payee: "Test Payee", drawer: "Test Drawer", address: "1 Test Street", chequeNo: "123456", chequeDate: "2026-11-02",
  amount: "125000", reason: "Exceeds arrangement", returned: "2026-11-10", memoReceived: "2026-11-12", debt: "Goods supplied",
};

test("reproduces the dates the Supreme Court worked out in Saketh India", () => {
  // Fifteen days ended 14-10-1995; the month ran 16-10-1995 to 15-11-1995.
  const { dates } = chequeDates("1995-09-10", "1995-09-29");
  assert.deepEqual(dates.afterNotice, {
    payBy: "1995-10-14",
    fileFrom: "1995-10-15",
    fileBy: "1995-11-15",
    receivedAfterNoticeBy: false,
  });
});

test("notice is due thirty days after the bank's memo, not counting that day", () => {
  assert.equal(chequeDates("2026-10-14").dates.noticeBy, "2026-11-13");
  assert.equal(chequeDates("2026-10-14").dates.afterNotice, undefined);
});

test("a complaint can never start inside the drawer's fifteen days", () => {
  for (let i = 0; i < 400; i += 1) {
    const received = addDays("2027-12-01", i);
    const { afterNotice } = chequeDates("2027-12-01", received).dates;
    assert.equal(daysBetween(received, afterNotice.fileFrom), 16);
    assert.ok(daysBetween(afterNotice.fileFrom, afterNotice.fileBy) >= 28);
  }
});

test("a notice received after the last day to give it is flagged, not refused", () => {
  // Memo 01-12-2027: notice is due by 31-12-2027.
  const onTime = chequeDates("2027-12-01", "2027-12-31").dates.afterNotice;
  assert.equal(onTime.receivedAfterNoticeBy, false);
  const late = chequeDates("2027-12-01", "2028-01-02").dates.afterNotice;
  assert.equal(late.receivedAfterNoticeBy, true);
  // The later dates still follow from the receipt, so a notice sent in time
  // keeps its real deadlines.
  assert.equal(late.payBy, "2028-01-17");
});

test("a month from the 31st ends on the shorter month's last day", () => {
  assert.equal(addMonth("2027-01-31"), "2027-02-28");
  assert.equal(addMonth("2028-01-31"), "2028-02-29");
  assert.equal(addMonth("2026-12-15"), "2027-01-15");
});

test("impossible dates are refused, not rolled over", () => {
  assert.equal(isDay("2026-02-31"), false);
  assert.deepEqual(chequeDates("2026-02-31"), { problem: "need-return-date" });
  assert.deepEqual(chequeDates("2026-10-14", "2026-10-01"), { problem: "received-before-return" });
});

test("the notice carries the facts typed in, and nothing from the sample", () => {
  const text = draftNotice(FACTS);
  for (const fact of ["Test Payee", "Test Drawer", "123456", "02-11-2026", "₹1,25,000", "Exceeds arrangement", "10-11-2026", "12-11-2026", "Goods supplied"]) {
    assert.ok(text.includes(fact), fact);
  }
  assert.ok(!text.includes("40,000"));
  assert.ok(text.startsWith("DRAFT, FOR ADVOCATE REVIEW"));
});

test("a missing fact stays a visible gap", () => {
  assert.equal(missingFacts(NO_FACTS).length, 10);
  assert.deepEqual(missingFacts({ ...FACTS, amount: "0", returned: "soon" }), ["amount", "returned"]);
  assert.match(draftNotice({ ...FACTS, amount: "" }), /for \[amount\]/);
});

test("amounts are grouped the Indian way", () => {
  assert.equal(rupees("₹ 12,50,000"), "₹12,50,000");
  assert.equal(rupees("-5"), null);
  assert.equal(rupees("125000.50"), "₹1,25,000.50", "a demand notice keeps its paise");
  assert.equal(rupees("forty"), null);
});
