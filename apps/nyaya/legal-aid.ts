/** Free legal aid: who may qualify, and whom to call. Pure data and one pure
    function; the answers are never stored or logged.

    Categories and income limits mirror yazhi-api `agents/nyaya/eligibility.py`
    (Legal Services Authorities Act, 1987, s.12). Change both together. */
import type { Bi } from "@yazhi/workspace/types";

export type AidState = "tn" | "ts" | "other";

/** s.12(h) yearly income limit, for courts other than the Supreme Court. Each
    State revises its own: tnlegalservices.tn.gov.in/entitlement.htm and
    tslsa.telangana.gov.in/legal-services.php. A state that is not here gets
    "ask the authority", never a guessed limit. */
export const INCOME_LIMIT_INR: Partial<Record<AidState, number>> = { tn: 300_000, ts: 100_000 };

export interface AidCategory {
  clause: string;
  q: Bi;
}

/** s.12(a)–(g): any one is enough, whatever the income. */
export const AID_CATEGORIES: AidCategory[] = [
  { clause: "s.12(a)", q: { ta: "நீங்கள் பட்டியல் சாதி அல்லது பட்டியல் பழங்குடியைச் சேர்ந்தவரா?", en: "Do you belong to a Scheduled Caste or Scheduled Tribe?", te: "మీరు షెడ్యూల్డ్ కులం లేదా షెడ్యూల్డ్ తెగకు చెందినవారా?" } },
  { clause: "s.12(b)", q: { ta: "மனிதக் கடத்தலால் அல்லது கட்டாய உழைப்பால் பாதிக்கப்பட்டவரா?", en: "Are you a victim of trafficking or forced labour?", te: "మీరు మానవ అక్రమ రవాణా లేదా బలవంతపు పనికి బాధితులా?" } },
  { clause: "s.12(c)", q: { ta: "நீங்கள் பெண் அல்லது குழந்தையா?", en: "Are you a woman or a child?", te: "మీరు మహిళ లేదా పిల్లలా?" } },
  { clause: "s.12(d)", q: { ta: "உங்களுக்கு மாற்றுத்திறன் உள்ளதா?", en: "Do you have a disability?", te: "మీకు వైకల్యం ఉందా?" } },
  { clause: "s.12(e)", q: { ta: "பேரழிவு, இன வன்முறை அல்லது சாதி வன்கொடுமையால் பாதிக்கப்பட்டவரா?", en: "Are you a victim of a disaster, ethnic violence or a caste atrocity?", te: "మీరు విపత్తు, జాతి హింస లేదా కుల దౌర్జన్యానికి బాధితులా?" } },
  { clause: "s.12(f)", q: { ta: "நீங்கள் ஒரு தொழிற்சாலைத் தொழிலாளரா?", en: "Are you an industrial workman?", te: "మీరు పారిశ్రామిక కార్మికులా?" } },
  { clause: "s.12(g)", q: { ta: "நீங்கள் காவலில் உள்ளீர்களா (சிறை, காப்பகம் உட்பட)?", en: "Are you in custody (including a protective home)?", te: "మీరు కస్టడీలో ఉన్నారా (రక్షణ గృహంతో సహా)?" } },
];

export interface AidResult {
  /** `ask`: these answers cannot settle it. Never a flat "no". */
  verdict: "may-qualify" | "ask";
  clauses: string[];
}

/** What the answers point to. The District Legal Services Authority decides.

    `answers` lines up with AID_CATEGORIES; `incomeWithinLimit` is ignored for
    a state whose limit is not known here. */
export function checkAid(answers: readonly (boolean | undefined)[], state: AidState, incomeWithinLimit?: boolean): AidResult {
  const clauses = AID_CATEGORIES.filter((_, i) => answers[i] === true).map((c) => c.clause);
  if (INCOME_LIMIT_INR[state] !== undefined && incomeWithinLimit) clauses.push("s.12(h)");
  return { verdict: clauses.length > 0 ? "may-qualify" : "ask", clauses };
}

export interface AidContact {
  id: string;
  name: Bi;
  phones: { label: Bi; number: string }[];
  hours?: Bi;
  address?: string;
  email?: string;
  source: string;
}

export const CONTACTS_CHECKED = "2026-12-23";

const HELPLINE: Bi = { ta: "உதவி எண்", en: "Helpline", te: "సహాయ నంబర్" };
const TOLL_FREE: Bi = { ta: "கட்டணமில்லா எண்", en: "Toll-free", te: "టోల్ ఫ్రీ" };

/** Copied from each authority's own page on CONTACTS_CHECKED. */
export const AID_CONTACTS: AidContact[] = [
  {
    id: "nalsa",
    name: { ta: "தேசிய சட்டப் பணிகள் ஆணைக் குழு (NALSA)", en: "National Legal Services Authority (NALSA)", te: "జాతీయ న్యాయ సేవల ప్రాధికార సంస్థ (NALSA)" },
    phones: [{ label: HELPLINE, number: "15100" }],
    source: "https://telangana.nalsa.gov.in/?p=6510",
  },
  {
    id: "tn",
    name: { ta: "தமிழ்நாடு மாநில சட்டப் பணிகள் ஆணைக் குழு", en: "Tamil Nadu State Legal Services Authority", te: "తమిళనాడు రాష్ట్ర న్యాయ సేవల ప్రాధికార సంస్థ" },
    phones: [
      { label: TOLL_FREE, number: "1800 4252 441" },
      { label: HELPLINE, number: "044 25342441" },
    ],
    hours: { ta: "வேலை நாட்களில் காலை 10 – மாலை 6", en: "10 am to 6 pm on working days", te: "పని దినాల్లో ఉదయం 10 – సాయంత్రం 6" },
    address: "Gate No. 6, North Fort Road, High Court Campus, Chennai 600 104",
    email: "tnslsa@gmail.com",
    source: "https://tamilnadu.nalsa.gov.in/?p=721",
  },
  {
    id: "ts",
    name: { ta: "தெலங்கானா மாநில சட்டப் பணிகள் ஆணைக் குழு", en: "Telangana State Legal Services Authority", te: "తెలంగాణ రాష్ట్ర న్యాయ సేవల ప్రాధికార సంస్థ" },
    phones: [{ label: TOLL_FREE, number: "15100" }],
    address: "1st & 2nd Floor, Nyaya Seva Sadan, High Court Premises, Hyderabad 500 066",
    // Spelt this way on the authority's own page.
    email: "telenganaslsa@gmail.com",
    source: "https://telangana.nalsa.gov.in/?p=6510",
  },
];
