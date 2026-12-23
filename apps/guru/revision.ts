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

export function plusDays(day: string, days: number): string {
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
  const old = list.find((m) => m.id === id);
  const rest = list.filter((m) => m.id !== id);
  if (!correct) return [...rest, { id, streak: 0, due: today }];
  if (!old || old.due > today) return list;
  const gap = GAPS[old.streak];
  return gap === undefined ? rest : [...rest, { id, streak: old.streak + 1, due: plusDays(today, gap) }];
}

/** What to ask today, longest overdue first. */
export function due(list: Missed[], today: string): string[] {
  return list
    .filter((m) => m.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due))
    .map((m) => m.id);
}

/** Only the entries for questions the app can still ask. A question dropped
    from the set would otherwise stay in the stored list for good: it can
    never be answered, so it can never be retired. */
export function keepKnown(list: Missed[], known: (id: string) => boolean): Missed[] {
  return list.every((m) => known(m.id)) ? list : list.filter((m) => known(m.id));
}

/** What to ask today, among the questions the app can still ask. */
export function dueQuestions(list: Missed[], today: string, known: (id: string) => boolean): string[] {
  return due(list, today).filter(known);
}
