"use client";
/** Nyaya's working tools: cheque-bounce dates, the notice draft, the free
    legal-aid check and the people to call. The rules live in ./cheque.ts and
    ./legal-aid.ts, with their sources and tests.

    What a person types here stays in component state: not in a store, not in
    the audit log. A reload forgets it (PRD N3).

    Tamil copy here was signed off by Parthiban (ParthibanS2810) in his
    review of PR 116 on 2026-12-23, except the late-receipt line
    (`LATE_RECEIPT`), which is a DRAFT added after it. Telugu has no named
    reviewer yet. */
import { useId, useState, type ReactNode } from "react";
import type { ModuleContext } from "@yazhi/workspace";
import type { Bi } from "@yazhi/workspace/types";
import { Panel, Pill, SampleTag } from "../shared/kit";
import { NO_FACTS, chequeDates, daysBetween, draftNotice, indian, isDay, missingFacts, type ChequeFacts, type Day } from "./cheque";
import { AID_CATEGORIES, AID_CONTACTS, CONTACTS_CHECKED, INCOME_LIMIT_INR, checkAid, type AidState } from "./legal-aid";
import { SAMPLE_CHEQUE } from "./samples";

/** Shown when the notice arrived after the last day to give it. DRAFT: the
    Tamil and Telugu need a named native reviewer, and an advocate should
    confirm the wording before release. */
const LATE_RECEIPT: Bi = {
  ta: "அறிவிப்பு 30 நாள் கெடுவுக்குப் பிறகு கிடைத்துள்ளது. 30 நாட்களுக்குள் அனுப்பியிருந்தால் சரி; அஞ்சல் அல்லது கூரியர் ரசீதில் உள்ள தேதியைச் சரிபாருங்கள். தாமதமாக அனுப்பியிருந்தால், உடனே ஒரு வழக்கறிஞரிடம் பேசுங்கள்.",
  en: "The notice arrived after the 30-day deadline. That is fine if it was sent within the 30 days: check the date on your postal or courier receipt. If it was sent late, speak to an advocate now.",
  te: "నోటీసు 30 రోజుల గడువు తర్వాత అందింది. 30 రోజుల్లో పంపి ఉంటే సరిపోతుంది; పోస్టు లేదా కొరియర్ రసీదులో తేదీ సరిచూడండి. ఆలస్యంగా పంపి ఉంటే, వెంటనే న్యాయవాదితో మాట్లాడండి.",
};

type T = ModuleContext["t"];

const FIELD = "mt-1 block min-h-11 w-full rounded-lg border bub-edge bub-bg px-3 text-sm bub-ink bub-focus-edge-accent";
const QUIET = "min-h-11 rounded-full border bub-edge px-5 text-sm bub-muted bub-hover-ink";
const GO = "min-h-11 rounded-full bub-bg-accent px-5 text-sm font-semibold bub-on-accent bub-hover-bg-accent";

/** Today on this device's calendar, not in UTC: 2 am in Chennai is still today. */
function today(): Day {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function save(name: string, type: string, body: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name;
  a.click();
  // Revoking in the same tick can cancel the download in Firefox and Safari.
  setTimeout(() => URL.revokeObjectURL(a.href), 0);
}

const tel = (number: string) => `tel:${number.replace(/\s/g, "")}`;

/* ----------------------------------------------------- people to call */

export function LegalAid({ ctx }: { ctx: ModuleContext }) {
  const { t } = ctx;
  return (
    <Panel eyebrow={t({ ta: "உதவி பெற", en: "Get help", te: "సహాయం పొందండి" })} title={t({ ta: "இலவச சட்ட உதவிக்கு அழையுங்கள்", en: "Call for free legal aid", te: "ఉచిత న్యాయ సహాయానికి కాల్ చేయండి" })}>
      <ul className="space-y-2 text-sm">
        {AID_CONTACTS.map((c) => (
          <li key={c.id} className="rounded-lg border bub-edge bub-bg-1 p-3">
            <p className="font-semibold bub-ink">{t(c.name)}</p>
            {c.phones.map((p) => (
              <a key={p.number} href={tel(p.number)} className="flex min-h-11 items-center gap-2 bub-accent">
                <span className="text-xs bub-muted">{t(p.label)}</span>
                <span className="font-mono underline underline-offset-4">{p.number}</span>
              </a>
            ))}
            {c.hours && <p className="text-xs bub-muted">{t(c.hours)}</p>}
            {c.address && <p className="text-xs bub-muted" lang="en">{c.address}</p>}
            {c.email && (
              <a href={`mailto:${c.email}`} className="inline-flex min-h-11 items-center break-all text-xs underline underline-offset-4 bub-muted">
                {c.email}
              </a>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] bub-muted">
        {t({ ta: "ஆணையங்களின் தளங்களில் சரிபார்த்த நாள்", en: "Checked against each authority's own site on", te: "ప్రాధికార సంస్థల సైట్‌లలో తనిఖీ చేసిన తేదీ" })} {indian(CONTACTS_CHECKED)}.{" "}
        {t({ ta: "உங்கள் வழக்குக்கு ஆலோசனை வேண்டுமானால் — ஒரு வழக்கறிஞர்.", en: "For advice on your own case — a lawyer.", te: "మీ కేసుపై సలహా కోసం — న్యాయవాది." })}
      </p>
    </Panel>
  );
}

/** One line under a live answer: there is always a person to turn to, whether
    Nyaya answered or refused. */
export function HelplineNote({ ctx }: { ctx: ModuleContext }) {
  return (
    <p className="mt-1 text-xs bub-muted">
      {ctx.t({ ta: "ஒருவரிடம் பேச வேண்டுமா? இலவச சட்ட உதவி எண்", en: "Need to talk to a person? Free legal-aid helpline", te: "ఒకరితో మాట్లాడాలా? ఉచిత న్యాయ సహాయ నంబర్" })}{" "}
      <a href={tel("15100")} className="inline-flex min-h-11 items-center font-mono underline underline-offset-4 bub-accent">
        15100
      </a>
    </p>
  );
}

/* ---------------------------------------------------------- the dates */

function DateField({ label, hint, value, max, onChange }: { label: string; hint?: string; value: Day; max?: Day; onChange: (v: Day) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm bub-ink">
        {label}
      </label>
      <input id={id} type="date" value={value} max={max} aria-describedby={hint ? `${id}-h` : undefined} onChange={(e) => onChange(e.target.value)} className={FIELD} />
      {hint && (
        <p id={`${id}-h`} className="mt-1 text-xs bub-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function daysLeft(t: T, day: Day, now: Day): string {
  const left = daysBetween(now, day);
  if (left < 0) return t({ ta: "முடிந்துவிட்டது", en: "Passed", te: "ముగిసింది" });
  if (left === 0) return t({ ta: "இன்றே கடைசி நாள்", en: "Last day is today", te: "ఈరోజే చివరి రోజు" });
  if (left === 1) return t({ ta: "1 நாள் உள்ளது", en: "1 day left", te: "1 రోజు ఉంది" });
  return t({ ta: `${left} நாட்கள் உள்ளன`, en: `${left} days left`, te: `${left} రోజులు ఉన్నాయి` });
}

function Step({ n, title, day, section, note, badge, urgent }: { n: number; title: string; day: ReactNode; section: string; note?: string; badge?: string; urgent?: boolean }) {
  return (
    <li className="flex gap-3 rounded-lg border bub-edge bub-bg-1 p-3">
      <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bub-bg-accent-soft font-mono text-xs bub-accent">{n}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm bub-muted">{title}</p>
        <p className="flex flex-wrap items-center gap-2 text-lg font-semibold bub-ink">
          <span>{day}</span>
          {badge && <Pill tone={urgent ? "warn" : "ok"}>{badge}</Pill>}
        </p>
        {note && <p className="mt-1 text-xs bub-muted">{note}</p>}
        <p className="mt-1 font-mono text-[11px] bub-muted" lang="en">{section}</p>
      </div>
    </li>
  );
}

const icsDay = (day: Day) => day.replace(/-/g, "");

export function Deadlines({ ctx }: { ctx: ModuleContext }) {
  const { t } = ctx;
  const [memo, setMemo] = useState<Day>("");
  const [received, setReceived] = useState<Day>("");
  const now = today();
  const result = chequeDates(memo, received || undefined);
  const dates = "dates" in result ? result.dates : null;
  const after = dates?.afterNotice;
  const late = dates !== null && daysBetween(now, dates.noticeBy) < 0;
  const soon = (day: Day) => daysBetween(now, day) <= 7;

  const exportDates = () => {
    if (!dates) return;
    const events: [Day, string][] = [[dates.noticeBy, "Last day for the cheque notice — s.138(b)"]];
    if (after) events.push([after.fileFrom, "First day a complaint can be filed"], [after.fileBy, "Last day to file the complaint — s.142(1)(b)"]);
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
    const body = events
      .map(([day, what], i) => `BEGIN:VEVENT\r\nUID:${icsDay(day)}-${i}-${stamp}@nyaya.yazhi.dev\r\nDTSTAMP:${stamp}\r\nDTSTART;VALUE=DATE:${icsDay(day)}\r\nSUMMARY:${what}\r\nDESCRIPTION:Worked out by Nyaya. Confirm with an advocate.\r\nEND:VEVENT`)
      .join("\r\n");
    save("cheque-dates.ics", "text/calendar", `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Yazhi//Nyaya//EN\r\n${body}\r\nEND:VCALENDAR\r\n`);
    ctx.log("Exported cheque dates (.ics)", ["Negotiable Instruments Act, 1881 s.138, s.142"]);
  };

  return (
    <Panel
      accentEdge
      eyebrow={t({ ta: "காசோலை திரும்பியதா?", en: "Cheque came back unpaid?", te: "చెక్ తిరిగి వచ్చిందా?" })}
      title={t({ ta: "உங்கள் கடைசி நாட்கள்", en: "Your last dates", te: "మీ చివరి తేదీలు" })}
      actions={<Pill tone="ok">{t({ ta: "எங்கும் சேமிக்கப்படவில்லை", en: "stored nowhere", te: "ఎక్కడా నిల్వ లేదు" })}</Pill>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField
          label={t({ ta: "வங்கித் தகவல் உங்களுக்குக் கிடைத்த நாள்", en: "Day the bank told you it was unpaid", te: "బ్యాంకు మీకు తెలియజేసిన తేదీ" })}
          hint={t({ ta: "வங்கி கொடுத்த சீட்டில் அல்லது செய்தியில் இருக்கும்.", en: "It is on the bank's return memo or message.", te: "బ్యాంకు మెమో లేదా సందేశంలో ఉంటుంది." })}
          value={memo}
          max={now}
          onChange={setMemo}
        />
        <DateField
          label={t({ ta: "அறிவிப்பு அவருக்குக் கிடைத்த நாள்", en: "Day they received your notice", te: "నోటీసు వారికి అందిన తేదీ" })}
          hint={t({ ta: "இன்னும் அனுப்பவில்லை என்றால் விட்டுவிடுங்கள்.", en: "Leave empty if you have not sent one yet.", te: "ఇంకా పంపకపోతే ఖాళీగా వదలండి." })}
          value={received}
          max={now}
          onChange={setReceived}
        />
      </div>

      <div aria-live="polite" className="mt-4">
        {"problem" in result && result.problem === "received-before-return" && (
          <p role="alert" className="rounded-lg border bub-edge-accent bub-bg-accent-soft p-3 text-sm bub-ink">
            {t({ ta: "வங்கித் தகவலுக்கு முன்பே அறிவிப்பு கிடைத்திருக்க முடியாது. இரண்டு தேதிகளையும் சரிபாருங்கள்.", en: "The notice can't have arrived before the bank's memo. Check both dates.", te: "బ్యాంకు సమాచారానికి ముందే నోటీసు అందదు. రెండు తేదీలనూ సరిచూడండి." })}
          </p>
        )}
        {"problem" in result && result.problem === "need-return-date" && (
          <p className="text-sm bub-muted">{t({ ta: "முதல் தேதியை இடுங்கள்; கடைசி நாட்கள் இங்கே தெரியும்.", en: "Enter the first date and your last dates appear here.", te: "మొదటి తేదీ ఇవ్వండి; చివరి తేదీలు ఇక్కడ కనిపిస్తాయి." })}</p>
        )}
        {dates && (
          <>
            <ol className="space-y-2">
              <Step
                n={1}
                title={t({ ta: "எழுத்து அறிவிப்பு கொடுக்கக் கடைசி நாள்", en: "Last day to give written notice", te: "రాతపూర్వక నోటీసుకు చివరి తేదీ" })}
                day={indian(dates.noticeBy)}
                badge={after ? undefined : daysLeft(t, dates.noticeBy, now)}
                urgent={soon(dates.noticeBy)}
                note={after ? undefined : t({ ta: "கடைசி நாளுக்காகக் காத்திருக்க வேண்டாம். அனுப்பியதற்கான சான்றை வைத்திருங்கள்.", en: "Don't wait for the last day. Keep proof that you sent it.", te: "చివరి రోజు వరకు ఆగవద్దు. పంపిన రుజువు ఉంచుకోండి." })}
                section="Negotiable Instruments Act, 1881 · s.138 proviso (b)"
              />
              {after && (
                <>
                  <Step
                    n={2}
                    title={t({ ta: "அவர் பணம் செலுத்தக் கடைசி நாள்", en: "Last day for them to pay", te: "వారు చెల్లించడానికి చివరి తేదీ" })}
                    day={indian(after.payBy)}
                    section="s.138 proviso (c)"
                  />
                  <Step
                    n={3}
                    title={t({ ta: "புகார் தாக்கல் செய்யும் காலம்", en: "Time to file the complaint", te: "ఫిర్యాదు దాఖలు చేసే కాలం" })}
                    day={`${indian(after.fileFrom)} → ${indian(after.fileBy)}`}
                    badge={daysBetween(now, after.fileFrom) > 0 ? t({ ta: "இன்னும் தொடங்கவில்லை", en: "Not open yet", te: "ఇంకా మొదలు కాలేదు" }) : daysLeft(t, after.fileBy, now)}
                    urgent={daysBetween(now, after.fileFrom) > 0 || soon(after.fileBy)}
                    note={t({ ta: "முதல் நாளுக்கு முன் தாக்கல் செய்தால் நீதிமன்றம் ஏற்காது.", en: "A court will not accept one filed before the first day.", te: "మొదటి రోజుకు ముందు దాఖలు చేస్తే కోర్టు స్వీకరించదు." })}
                    section="s.142(1)(b) · Yogendra Pratap Singh v. Savitri Pandey (2014) 12 S.C.R. 26"
                  />
                </>
              )}
            </ol>
            {after?.receivedAfterNoticeBy && (
              <p role="alert" className="mt-3 rounded-lg border bub-edge-accent bub-bg-accent-soft p-3 text-sm bub-ink">
                {t(LATE_RECEIPT)}
              </p>
            )}
            {((!after && late) || (after && daysBetween(now, after.fileBy) < 0)) && (
              <p role="alert" className="mt-3 rounded-lg border bub-edge-accent bub-bg-accent-soft p-3 text-sm bub-ink">
                {after
                  ? t({ ta: "தாமதத்துக்குப் போதிய காரணம் இருந்தால் நீதிமன்றம் ஏற்கலாம். உடனே ஒரு வழக்கறிஞரிடம் பேசுங்கள்.", en: "A court may still accept a late complaint if there was good reason for the delay. Speak to an advocate now.", te: "ఆలస్యానికి తగిన కారణం ఉంటే కోర్టు స్వీకరించవచ్చు. వెంటనే న్యాయవాదితో మాట్లాడండి." })
                  : t({ ta: "அறிவிப்புக்கான 30 நாட்கள் முடிந்துவிட்டன. வேறு வழிகள் இருக்கலாம்; உடனே ஒரு வழக்கறிஞரிடம் பேசுங்கள்.", en: "The 30 days for notice are over. Other routes may be open; speak to an advocate now.", te: "నోటీసుకు 30 రోజులు ముగిశాయి. ఇతర మార్గాలు ఉండవచ్చు; వెంటనే న్యాయవాదితో మాట్లాడండి." })}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={exportDates} className={GO}>
                {t({ ta: "நாட்காட்டியில் சேர் (.ics)", en: "Add to calendar (.ics)", te: "క్యాలెండర్‌కు చేర్చు (.ics)" })}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMemo("");
                  setReceived("");
                }}
                className={QUIET}
              >
                {t({ ta: "அழி", en: "Clear", te: "తొలగించు" })}
              </button>
            </div>
          </>
        )}
      </div>
      <p className="mt-4 text-xs bub-muted">
        {t({ ta: "இது சட்டத் தகவல், ஆலோசனை அல்ல. தேதிகளை ஒரு வழக்கறிஞரிடம் உறுதி செய்யுங்கள்.", en: "This is legal information, not advice. Confirm the dates with an advocate.", te: "ఇది చట్ట సమాచారం, సలహా కాదు. తేదీలను న్యాయవాదితో నిర్ధారించుకోండి." })}
      </p>
    </Panel>
  );
}

/* --------------------------------------------------- eligibility */

const STATES: { id: AidState; label: Bi }[] = [
  { id: "tn", label: { ta: "தமிழ்நாடு", en: "Tamil Nadu", te: "తమిళనాడు" } },
  { id: "ts", label: { ta: "தெலங்கானா", en: "Telangana", te: "తెలంగాణ" } },
  { id: "other", label: { ta: "வேறு மாநிலம்", en: "Another state", te: "ఇతర రాష్ట్రం" } },
];

function YesNo({ t, n, question, value, onChange }: { t: T; n: number; question: string; value?: boolean; onChange: (v: boolean) => void }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bub-edge p-3 text-sm">
      <span className="min-w-0 flex-1 basis-56 bub-ink">
        {n}. {question}
      </span>
      <span className="flex gap-1.5" role="group" aria-label={question}>
        {[true, false].map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={value === v}
            onClick={() => onChange(v)}
            className={`min-h-11 min-w-14 rounded-full border px-3 text-xs ${value === v ? "bub-edge-accent bub-bg-accent font-semibold bub-on-accent" : "bub-edge bub-muted bub-hover-ink"}`}
          >
            {v ? t({ ta: "ஆம்", en: "Yes", te: "అవును" }) : t({ ta: "இல்லை", en: "No", te: "కాదు" })}
          </button>
        ))}
      </span>
    </li>
  );
}

export function Eligibility({ ctx }: { ctx: ModuleContext }) {
  const { t } = ctx;
  const [answers, setAnswers] = useState<(boolean | undefined)[]>(() => AID_CATEGORIES.map(() => undefined));
  const [state, setState] = useState<AidState>("tn");
  const [income, setIncome] = useState<boolean | undefined>(undefined);
  const limit = INCOME_LIMIT_INR[state];
  const result = checkAid(answers, state, income);
  const yes = result.verdict === "may-qualify";
  // One "yes" settles it, so nobody has to answer the rest.
  const done = yes || (answers.every((x) => x !== undefined) && (limit === undefined || income !== undefined));
  const rupee = limit?.toLocaleString("en-IN");
  return (
    <Panel
      accentEdge
      eyebrow={t({ ta: "இலவச சட்ட உதவி", en: "Free legal aid", te: "ఉచిత న్యాయ సహాయం" })}
      title={t({ ta: "தகுதி இருக்கலாமா?", en: "May I qualify?", te: "నేను అర్హుడినా?" })}
      actions={<Pill tone="ok">{t({ ta: "எங்கும் சேமிக்கப்படவில்லை", en: "stored nowhere", te: "ఎక్కడా నిల్వ లేదు" })}</Pill>}
    >
      <p className="mb-3 text-sm bub-muted">{t({ ta: "ஒன்றுக்கு “ஆம்” என்றாலே போதும்.", en: "One “yes” is enough.", te: "ఒక్క “అవును” చాలు." })}</p>
      <fieldset className="mb-3">
        <legend className="mb-1 text-sm bub-ink">{t({ ta: "உங்கள் மாநிலம்", en: "Your state", te: "మీ రాష్ట్రం" })}</legend>
        <div className="flex flex-wrap gap-1.5">
          {STATES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={state === s.id}
              onClick={() => {
                setState(s.id);
                setIncome(undefined);
              }}
              className={`min-h-11 rounded-full border px-4 text-sm ${state === s.id ? "bub-edge-accent bub-bg-accent font-semibold bub-on-accent" : "bub-edge bub-muted bub-hover-ink"}`}
            >
              {t(s.label)}
            </button>
          ))}
        </div>
      </fieldset>
      <ol className="space-y-2">
        {AID_CATEGORIES.map((c, i) => (
          <YesNo key={c.clause} t={t} n={i + 1} question={t(c.q)} value={answers[i]} onChange={(v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))} />
        ))}
        {limit !== undefined && (
          <YesNo
            t={t}
            n={AID_CATEGORIES.length + 1}
            question={t({ ta: `உங்கள் ஆண்டு வருமானம் ₹${rupee} அல்லது அதற்குக் குறைவா?`, en: `Is your yearly income ₹${rupee} or less?`, te: `మీ వార్షిక ఆదాయం ₹${rupee} లేదా అంతకంటే తక్కువా?` })}
            value={income}
            onChange={setIncome}
          />
        )}
      </ol>
      <div aria-live="polite">
        {done && (
          <div className={`mt-4 rounded-xl border p-3 text-sm ${yes ? "bub-edge-accent bub-bg-accent-soft" : "bub-edge"}`}>
            <p className="font-semibold bub-ink">
              {yes
                ? t({ ta: "இலவச சட்ட உதவிக்கு நீங்கள் தகுதி பெறலாம்.", en: "You may be eligible for free legal aid.", te: "మీరు ఉచిత న్యాయ సహాయానికి అర్హులు కావచ్చు." })
                : t({ ta: "இந்தக் கேள்விகளின்படி தெளிவில்லை — ஆனாலும் கேட்கலாம்.", en: "Not clear from these questions — you can still ask.", te: "ఈ ప్రశ్నల ప్రకారం స్పష్టంగా లేదు — అయినా అడగవచ్చు." })}
            </p>
            <p className="mt-1 bub-muted">
              {t({ ta: "சட்டப் பணிகள் ஆணைக் குழுச் சட்டம், 1987", en: "Legal Services Authorities Act, 1987", te: "న్యాయ సేవల ప్రాధికార సంస్థల చట్టం, 1987" })}, <span className="font-mono">{yes ? result.clauses.join(", ") : "s.12"}</span>.{" "}
              {t({ ta: "உங்கள் மாவட்ட சட்டப் பணிகள் ஆணைக் குழுவே முடிவு செய்யும்.", en: "Your District Legal Services Authority decides.", te: "మీ జిల్లా న్యాయ సేవల ప్రాధికార సంస్థ నిర్ణయిస్తుంది." })}
            </p>
            {limit === undefined && !yes && (
              <p className="mt-1 bub-muted">{t({ ta: "வருமான வரம்பு மாநிலத்துக்கு மாநிலம் மாறும்; 15100 இல் கேளுங்கள்.", en: "The income limit differs by state; ask on 15100.", te: "ఆదాయ పరిమితి రాష్ట్రాన్ని బట్టి మారుతుంది; 15100లో అడగండి." })}</p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              <a href={tel("15100")} className={`${GO} inline-flex items-center`}>
                {t({ ta: "15100 ஐ அழை", en: "Call 15100", te: "15100కు కాల్ చేయండి" })}
              </a>
              <button
                type="button"
                onClick={() => {
                  setAnswers(AID_CATEGORIES.map(() => undefined));
                  setIncome(undefined);
                }}
                className={QUIET}
              >
                {t({ ta: "பதில்களை அழி", en: "Clear my answers", te: "సమాధానాలు తొలగించు" })}
              </button>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------- the draft */

const FACT_FIELDS: { key: keyof ChequeFacts; label: Bi; type?: "date"; numeric?: boolean; wide?: boolean }[] = [
  { key: "payee", label: { ta: "காசோலை யார் பெயரில்", en: "Cheque made out to", te: "చెక్ ఎవరి పేరున" } },
  { key: "drawer", label: { ta: "காசோலை கொடுத்தவர்", en: "Person who gave the cheque", te: "చెక్ ఇచ్చినవారు" } },
  { key: "address", label: { ta: "கொடுத்தவரின் முகவரி", en: "Their address", te: "వారి చిరునామా" }, wide: true },
  { key: "chequeNo", label: { ta: "காசோலை எண்", en: "Cheque number", te: "చెక్ నంబర్" }, numeric: true },
  { key: "amount", label: { ta: "தொகை (₹)", en: "Amount (₹)", te: "మొత్తం (₹)" }, numeric: true },
  { key: "chequeDate", label: { ta: "காசோலைத் தேதி", en: "Date on the cheque", te: "చెక్ తేదీ" }, type: "date" },
  { key: "returned", label: { ta: "வங்கி திருப்பிய நாள்", en: "Day the bank returned it", te: "బ్యాంకు తిరిగి పంపిన తేదీ" }, type: "date" },
  { key: "memoReceived", label: { ta: "வங்கித் தகவல் கிடைத்த நாள்", en: "Day the bank's memo reached you", te: "బ్యాంకు మెమో అందిన తేదీ" }, type: "date" },
  { key: "reason", label: { ta: "வங்கி சொன்ன காரணம்", en: "Reason on the bank's memo", te: "బ్యాంకు మెమోలోని కారణం" } },
  { key: "debt", label: { ta: "காசோலை எதற்காக", en: "What the cheque was for", te: "చెక్ దేనికోసం" }, wide: true },
];

export function Draft({ ctx }: { ctx: ModuleContext }) {
  const { t, lang } = ctx;
  const base = useId();
  const [facts, setFacts] = useState<ChequeFacts>(NO_FACTS);
  const gaps = missingFacts(facts);
  const notice = draftNotice(facts);
  const started = FACT_FIELDS.some((f) => facts[f.key].trim() !== "");
  const sample = facts === SAMPLE_CHEQUE;
  const noticeBy = isDay(facts.memoReceived) ? chequeDates(facts.memoReceived) : null;
  return (
    <Panel
      accentEdge
      eyebrow={t({ ta: "அறிவிப்பு வரைவு", en: "Notice draft", te: "నోటీసు ముసాయిదా" })}
      title={t({ ta: "காசோலை திரும்புதல் — அறிவிப்பு", en: "Cheque dishonour — notice", te: "చెక్ బౌన్స్ — నోటీసు" })}
      actions={<Pill tone="warn">{t({ ta: "வரைவு · வழக்கறிஞர் மதிப்பாய்வு", en: "draft · advocate review", te: "ముసాయిదా · న్యాయవాది సమీక్ష" })}</Pill>}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setFacts(SAMPLE_CHEQUE)} className={QUIET}>
          {t({ ta: "மாதிரியை நிரப்பு", en: "Fill with a sample", te: "నమూనా నింపు" })}
        </button>
        {started && (
          <button type="button" onClick={() => setFacts(NO_FACTS)} className={QUIET}>
            {t({ ta: "அழி", en: "Clear", te: "తొలగించు" })}
          </button>
        )}
        {sample && <SampleTag lang={lang} />}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {FACT_FIELDS.map((f) => (
          <div key={f.key} className={f.wide ? "sm:col-span-2" : undefined}>
            <label htmlFor={`${base}-${f.key}`} className="block text-sm bub-ink">
              {t(f.label)}
            </label>
            <input
              id={`${base}-${f.key}`}
              type={f.type ?? "text"}
              inputMode={f.numeric ? "numeric" : undefined}
              autoComplete="off"
              value={facts[f.key]}
              onChange={(e) => setFacts((x) => ({ ...x, [f.key]: e.target.value }))}
              className={FIELD}
            />
          </div>
        ))}
      </div>
      {started && (
        <div className="mt-5 space-y-3">
          <p role="status" className="text-sm bub-ink">
            {gaps.length === 0
              ? t({ ta: "எல்லா விவரங்களும் உள்ளன. இனி வழக்கறிஞர் பார்க்க வேண்டும்.", en: "Every detail is in. Next, an advocate must review it.", te: "అన్ని వివరాలు ఉన్నాయి. ఇక న్యాయవాది చూడాలి." })
              : t({ ta: `இன்னும் ${gaps.length} விவரம் தேவை; வரைவில் [ ] எனத் தெரியும்.`, en: `${gaps.length} still to fill in; shown as [ ] in the draft.`, te: `ఇంకా ${gaps.length} వివరాలు కావాలి; ముసాయిదాలో [ ] గా కనిపిస్తాయి.` })}
          </p>
          {noticeBy && "dates" in noticeBy && (
            <p className="text-sm bub-ink">
              {t({ ta: "அறிவிப்பு கொடுக்கக் கடைசி நாள்", en: "Last day to give this notice", te: "ఈ నోటీసుకు చివరి తేదీ" })}: <strong>{indian(noticeBy.dates.noticeBy)}</strong> · {daysLeft(t, noticeBy.dates.noticeBy, today())}
            </p>
          )}
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg border bub-edge bub-bg-1 p-3 text-xs bub-ink" data-lenis-prevent lang="en" tabIndex={0} aria-label={t({ ta: "அறிவிப்பு வரைவு", en: "Notice draft", te: "నోటీసు ముసాయిదా" })}>
            {notice}
          </pre>
          <button
            type="button"
            onClick={() => {
              const html = `<html><head><meta charset="utf-8"><title>Draft notice</title></head><body><pre style="font-family:serif;white-space:pre-wrap">${notice.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre></body></html>`;
              save("draft-notice-for-advocate-review.doc", "application/msword", html);
              ctx.log("Downloaded notice draft (.doc) for advocate review", ["Negotiable Instruments Act, 1881 s.138"]);
            }}
            className={GO}
          >
            {t({ ta: "வரைவைப் பதிவிறக்கு (.doc)", en: "Download draft (.doc)", te: "ముసాయిదా డౌన్‌లోడ్ (.doc)" })}
          </button>
        </div>
      )}
    </Panel>
  );
}
