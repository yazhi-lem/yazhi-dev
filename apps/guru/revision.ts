/** Missed quiz questions come back until they stick. Pure: the screen passes
    today's date in and keeps the list on the device.

    A question enters the list when it is missed. It returns the same day,
    then 1, 3 and 7 days after each right answer in a row; the fourth right
    answer retires it. A miss starts it over. */

export interface Missed {
  id: string;
  /** right answers in a row since the last miss */
  streak: number;
  /** `YYYY-MM-DD`, the first day it should be asked again */
  due: string;
}

/** Days to wait after the 1st, 2nd and 3rd right answer in a row. */
export const GAPS = [1, 3, 7] as const;

/** True for a real calendar day written `YYYY-MM-DD`. */
export function isDay(day: unknown): day is string {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

/** True for an entry this file wrote. The list lives on the device, so an
    old build, a hand edit or a broken write can leave anything there. */
export function isMissed(entry: unknown): entry is Missed {
  if (typeof entry !== "object" || entry === null) return false;
  const m = entry as Record<string, unknown>;
  return (
    typeof m.id === "string" &&
    Number.isInteger(m.streak) &&
    (m.streak as number) >= 0 &&
    (m.streak as number) <= GAPS.length &&
    isDay(m.due)
  );
}

export function plusDays(day: string, days: number): string {
  if (!isDay(day)) throw new RangeError(`not a calendar day: ${String(day)}`);
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Today on this device's calendar, not in UTC. */
export function localDay(now: Date): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** The list after one answer. Getting a question right the first time adds
    nothing; answering early (before it is due) does not move it forward. */
export function mark(list: Missed[], id: string, correct: boolean, today: string): Missed[] {
  const old = list.find((m) => m.id === id && isMissed(m));
  const rest = list.filter((m) => m.id !== id);
  if (!correct) return [...rest, { id, streak: 0, due: today }];
  if (!old || old.due > today) return list;
  const gap = GAPS[old.streak];
  return gap === undefined ? rest : [...rest, { id, streak: old.streak + 1, due: plusDays(today, gap) }];
}

/** What to ask today, longest overdue first. */
export function due(list: Missed[], today: string): string[] {
  return list
    .filter((m) => isMissed(m) && m.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due))
    .map((m) => m.id);
}

/** Only well-formed entries for questions the app can still ask. A question
    dropped from the set would otherwise stay in the stored list for good: it
    can never be answered, so it can never be retired. A malformed entry is
    dropped too, so it can never break the practice list. */
export function keepKnown(list: Missed[], known: (id: string) => boolean): Missed[] {
  if (!Array.isArray(list)) return [];
  const keep = (m: Missed) => isMissed(m) && known(m.id);
  return list.every(keep) ? list : list.filter(keep);
}

/** What to ask today, among the questions the app can still ask. */
export function dueQuestions(list: Missed[], today: string, known: (id: string) => boolean): string[] {
  return due(list, today).filter(known);
}
