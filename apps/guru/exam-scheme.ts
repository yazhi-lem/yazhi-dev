/** TNPSC Group IV marks. Pure.

    Source: TNPSC Notification No. 07/2025 (25-04-2025), section 6, "Scheme of
    Examination": Part A Tamil Eligibility-cum-Scoring Test, 100 questions, 150
    marks; Part B General Studies 75 and Part C Aptitude and Mental Ability 25
    questions, 150 marks together; 3 hours; minimum qualifying marks 90 for all
    communities. 6.1: Parts B and C are evaluated only if Part A reaches 40%
    (60 marks), and all three are added for ranking. The 90-mark minimum is a
    total-only floor: section 6 sets no separate minimum for Parts B or C.

    Check each new notification before changing the year shown on screen. */
export const GROUP_IV = {
  notification: "07/2025",
  parts: { a: 100, b: 75, c: 25 },
  marksPerQuestion: 1.5,
  partAMinimum: 60,
  overallMinimum: 90,
} as const;

export interface RightAnswers {
  a: number;
  b: number;
  c: number;
}

export interface Standing {
  marks: RightAnswers;
  /** Part A reached 60, so Parts B and C are evaluated. */
  counted: boolean;
  /** What ranking uses: Part A alone when B and C are not evaluated. */
  total: number;
  /** Reached the minimum. Selection still depends on rank and vacancies. */
  qualifies: boolean;
  /** More right answers needed in Part A, then overall. While Part A is
      under its gate only Part A counts, so the overall figure is measured
      against `total`, not against a sum that ranking would not use. */
  moreInPartA: number;
  moreOverall: number;
}

const within = (n: number, max: number) => (Number.isFinite(n) ? Math.min(max, Math.max(0, Math.floor(n))) : 0);

export function standing(right: RightAnswers): Standing {
  const { parts, marksPerQuestion: each, partAMinimum, overallMinimum } = GROUP_IV;
  const marks = {
    a: within(right.a, parts.a) * each,
    b: within(right.b, parts.b) * each,
    c: within(right.c, parts.c) * each,
  };
  const counted = marks.a >= partAMinimum;
  const sum = marks.a + marks.b + marks.c;
  const total = counted ? sum : marks.a;
  return {
    marks,
    counted,
    total,
    qualifies: counted && total >= overallMinimum,
    moreInPartA: Math.max(0, Math.ceil((partAMinimum - marks.a) / each)),
    moreOverall: Math.max(0, Math.ceil((overallMinimum - total) / each)),
  };
}
