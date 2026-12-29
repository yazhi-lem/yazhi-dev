/** Cheque-bounce dates and the notice draft. Pure: no React, no storage, no
    clock — the screens pass today's date in.

    Law: Negotiable Instruments Act, 1881.
    - s.138 proviso (b): written notice within thirty days of the bank telling
      the payee that the cheque came back unpaid.
    - s.138 proviso (c): the drawer has fifteen days from receiving the notice.
    - s.142(1)(b): complaint within one month of the cause of action; a court
      may take a late one if there was sufficient cause.
    - A complaint filed before the fifteen days are over is "no complaint at
      all in the eyes of law": Yogendra Pratap Singh v. Savitri Pandey (2014)
      12 S.C.R. 26.
    - The day the cause of action arises is left out of the month: Saketh India
      Ltd. v. India Securities Ltd. (1999) 3 SCC 1 (fifteen days over on
      14-10-1995, so the month ran to 15-11-1995) and Econ Antri Ltd. v. Rom
      Industries Ltd. (2014) 11 SCC 769.

    The day an event happens is not counted. An advocate must confirm every
    date before anyone relies on it. */

/** A calendar day, `YYYY-MM-DD`. */
export type Day = string;

const DAY_MS = 86_400_000;

function parse(day: Day): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const date = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  // Reject 2026-02-31 instead of letting it roll into March.
  return format(date) === day ? date : null;
}

const format = (date: Date): Day => date.toISOString().slice(0, 10);

export const isDay = (day: string): boolean => parse(day) !== null;

export function addDays(day: Day, days: number): Day {
  const date = parse(day);
  if (!date) throw new RangeError(`not a calendar day: ${day}`);
  return format(new Date(date.getTime() + days * DAY_MS));
}

/** The same date next month, or that month's last day when it is shorter. */
export function addMonth(day: Day): Day {
  const date = parse(day);
  if (!date) throw new RangeError(`not a calendar day: ${day}`);
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return format(new Date(Date.UTC(y, m, Math.min(date.getUTCDate(), last))));
}

/** Whole days from `from` to `to`; negative once `to` has passed. */
export function daysBetween(from: Day, to: Day): number {
  const a = parse(from);
  const b = parse(to);
  if (!a || !b) throw new RangeError(`not a calendar day: ${a ? to : from}`);
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

/** 14-10-2026, the way Indian notices write a date. */
export const indian = (day: Day): string => (isDay(day) ? day.split("-").reverse().join("-") : day);

export interface ChequeDates {
  /** Last day to give written notice — s.138(b). */
  noticeBy: Day;
  /** Set once the date the drawer received the notice is known. */
  afterNotice?: {
    /** Last day for the drawer to pay — s.138(c). */
    payBy: Day;
    /** First day a complaint can be filed. */
    fileFrom: Day;
    /** Last day to file without asking the court to excuse delay — s.142(1)(b). */
    fileBy: Day;
    /** The drawer received the notice after the last day to give it. That is
        not proof the notice was late: s.138(b) counts to the day it was given
        (sent), not received, so the screen asks the person to check the send
        date rather than telling them they are too late. */
    receivedAfterNoticeBy: boolean;
  };
}

export type ChequeProblem = "need-return-date" | "received-before-return";

/** The dates that follow from the bank's memo and, if known, from the day the
    drawer received the notice. */
export function chequeDates(memoReceived: Day, noticeReceived?: Day): { dates: ChequeDates } | { problem: ChequeProblem } {
  if (!isDay(memoReceived)) return { problem: "need-return-date" };
  const dates: ChequeDates = { noticeBy: addDays(memoReceived, 30) };
  if (noticeReceived && isDay(noticeReceived)) {
    if (daysBetween(memoReceived, noticeReceived) < 0) return { problem: "received-before-return" };
    const payBy = addDays(noticeReceived, 15);
    const fileFrom = addDays(payBy, 1);
    dates.afterNotice = {
      payBy,
      fileFrom,
      fileBy: addMonth(fileFrom),
      receivedAfterNoticeBy: daysBetween(dates.noticeBy, noticeReceived) > 0,
    };
  }
  return { dates };
}

/* --------------------------------------------------------- the notice */

export interface ChequeFacts {
  payee: string;
  drawer: string;
  address: string;
  chequeNo: string;
  chequeDate: Day;
  amount: string;
  reason: string;
  returned: Day;
  memoReceived: Day;
  debt: string;
}

export const NO_FACTS: ChequeFacts = {
  payee: "", drawer: "", address: "", chequeNo: "", chequeDate: "", amount: "", reason: "", returned: "", memoReceived: "", debt: "",
};

/** ₹1,25,000 — or null when the text is not a positive amount. */
export function rupees(amount: string): string | null {
  const clean = amount.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean) || Number(clean) <= 0) return null;
  // Keep the paise as typed: a demand notice reads ₹1,25,000.50, not .5.
  return `₹${Number(clean).toLocaleString("en-IN", { minimumFractionDigits: clean.includes(".") ? 2 : 0, maximumFractionDigits: 2 })}`;
}

/** Facts still needed; the draft shows a bracketed gap for each. */
export function missingFacts(f: ChequeFacts): (keyof ChequeFacts)[] {
  return (Object.keys(NO_FACTS) as (keyof ChequeFacts)[]).filter((key) => {
    if (key === "amount") return rupees(f.amount) === null;
    if (key === "chequeDate" || key === "returned" || key === "memoReceived") return !isDay(f[key]);
    return !f[key].trim();
  });
}

/** The notice an advocate edits. Only what the person typed goes in: an
    unknown fact stays a visible gap, never a guess. */
export function draftNotice(f: ChequeFacts): string {
  const gaps = new Set(missingFacts(f));
  const say = (key: keyof ChequeFacts, gap: string) => {
    if (gaps.has(key)) return `[${gap}]`;
    if (key === "amount") return rupees(f.amount)!;
    if (key === "chequeDate" || key === "returned" || key === "memoReceived") return indian(f[key]);
    return f[key].trim();
  };
  const amount = say("amount", "amount");
  return `DRAFT, FOR ADVOCATE REVIEW — not legal advice, not for sending as is.

To: ${say("drawer", "name of the person who gave the cheque")}
${say("address", "their address")}

Subject: Notice under section 138 of the Negotiable Instruments Act, 1881 — cheque no. ${say("chequeNo", "cheque number")} dated ${say("chequeDate", "cheque date")} for ${amount}

Under instructions from my client, ${say("payee", "name of the person the cheque was made out to")}, I give you notice as follows.

1. You gave my client the above cheque towards: ${say("debt", "the debt or liability the cheque was for")}.
2. The bank returned the cheque unpaid on ${say("returned", "date the bank returned it")} with the reason "${say("reason", "reason on the bank's memo")}". My client received this information from the bank on ${say("memoReceived", "date the bank's memo was received")}.
3. You are called upon to pay my client the cheque amount of ${amount} within fifteen days of receiving this notice.
4. If you do not, my client will be free to take the steps the law allows, including a complaint under sections 138 and 142 of the Act.

[Advocate's name, enrolment number, address and date]`;
}
