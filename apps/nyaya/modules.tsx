"use client";
import { useEffect, useRef, useState } from "react";
import { Composer, Disclaimer, HandoffCard, PageChip, Panel, Pill, SampleTag, SourceCard, TypingDots, UploadCard, type UploadItem } from "../shared/kit";
import { uid, useShared, type ModuleContext, type ModuleDef } from "@yazhi/workspace";
import { answersFromSamples, AskModeNote, failureText, useLiveAsk } from "../shared/live-ask";
import { streamingAnswer, withoutLiveTurns } from "../shared/ask-mode";
import { Deadlines, Draft, Eligibility, HelplineNote, LegalAid } from "./clinic";
import { AGREEMENT, ASK_CHIPS, SECTIONS, findLegal } from "./samples";

const useSection = () => useShared<string | null>("nyaya.section", null);

type Turn = {
  id: string;
  q: string;
  pending: boolean;
  result?: ReturnType<typeof findLegal>;
  /** A live answer from yazhi-api's Nyaya (signed in), streamed as it arrives. */
  live?: { text: string; failed?: string; signIn?: boolean; streaming?: boolean };
};

function download(name: string, type: string, body: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* -------------------------------------------------------------- ask */

function Ask({ ctx }: { ctx: ModuleContext }) {
  const { t, lang } = ctx;
  const [turns, setTurns] = useShared<Turn[]>("nyaya.thread", []);
  const [section, setSection] = useSection();
  const live = useLiveAsk("nyaya", lang);
  const inflight = useRef<AbortController | null>(null);
  useEffect(() => () => inflight.current?.abort(), []);
  // A question asked while the Circle check is still running waits for it,
  // so a sample answer never appears before the screen says it is a sample.
  const held = useRef<string | null>(null);
  const ask = (q: string) => {
    if (live.mode === "checking") {
      held.current = q;
      return;
    }
    const id = uid();
    setTurns((ts) => [...ts, { id, q, pending: true }]);
    if (live.mode === "live") {
      // Signed in: yazhi-api's Nyaya answers from stored Act text, as this person.
      const patch = (next: Partial<Turn>) => setTurns((ts) => ts.map((x) => (x.id === id ? { ...x, ...next } : x)));
      inflight.current?.abort();
      const controller = new AbortController();
      inflight.current = controller;
      live
        .ask(q, (soFar) => patch({ pending: false, live: { text: soFar, streaming: true } }), controller.signal)
        .then((outcome) => {
          if (outcome.kind === "answer") {
            patch({ pending: false, live: { text: outcome.text } });
            ctx.log("Answered live by Nyaya on yazhi-api");
          } else {
            patch({ pending: false, live: { text: "", failed: failureText(outcome, lang), signIn: outcome.kind === "sign-in" } });
            ctx.log("Live answer failed");
          }
        })
        .catch(() => setTurns((ts) => ts.filter((x) => x.id !== id)));
      return;
    }
    window.setTimeout(() => {
      const result = findLegal(q);
      setTurns((ts) => ts.map((x) => (x.id === id ? { ...x, pending: false, result } : x)));
      if (result.kind === "answer") ctx.log(`Answered with citations`, [...new Set(result.a.steps.map((s) => `${SECTIONS[s.cite].title} ${SECTIONS[s.cite].locator}`))]);
      else ctx.log(result.kind === "advice" ? "Declined: asks for advice — handed to legal aid" : "Declined: no matching Act text — handed to legal aid");
    }, 650);
  };
  // Live answers belong to the signed-in person: once the screen is no
  // longer live (signed out, session lapsed), they leave the thread rather
  // than stay in memory for whoever uses the browser next.
  const signedOut = answersFromSamples(live.mode);
  useEffect(() => {
    if (!signedOut) return;
    inflight.current?.abort();
    setTurns(withoutLiveTurns);
  }, [signedOut, setTurns]);
  // While a live answer streams, the region is busy, so a screen reader
  // reads the answer once, when it is complete, not every chunk.
  const streaming = streamingAnswer(turns);
  useEffect(() => {
    if (live.mode === "checking" || !held.current) return;
    const q = held.current;
    held.current = null;
    ask(q);
  });
  const placeholder = lang === "te" ? "చట్టం గురించి తెలుగులో అడగండి…" : lang === "ta" ? "சட்டம் பற்றித் தமிழில் கேளுங்கள்…" : "Ask about a law…";
  return (
    <Panel accentEdge eyebrow="Nyaya" title={t({ ta: "சட்டத் தகவல், பிரிவுடன்", en: "Legal information, with the section", te: "చట్ట సమాచారం, సెక్షన్‌తో" })} actions={answersFromSamples(live.mode) ? <SampleTag lang={lang} /> : undefined}>
      <AskModeNote mode={live.mode} lang={lang} onSignIn={live.signIn} onRetry={live.retry} />
      {live.dialog}
      <div className="chat-scroll max-h-[34rem] space-y-5 overflow-y-auto pr-1" data-lenis-prevent aria-live="polite" aria-busy={streaming}>
        {turns.length === 0 && <Disclaimer lang={lang} />}
        {turns.map((turn) => (
          <div key={turn.id} className="space-y-2">
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bub-bg-3 px-3.5 py-2 text-sm bub-ink">{turn.q}</div>
            <div className="max-w-[92%] text-sm leading-relaxed bub-ink">
              {turn.pending ? (
                <TypingDots />
              ) : turn.live ? (
                turn.live.failed ? (
                  <div role="note" className="app-note">
                    <strong aria-hidden>!</strong>
                    <span>{turn.live.failed}</span>
                    {turn.live.signIn && (
                      <button type="button" className="app-note__action" onClick={live.signIn}>
                        {t({ ta: "உள்நுழைக", en: "Sign in", te: "సైన్ ఇన్" })}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <p className="whitespace-pre-wrap">{turn.live.text}</p>
                    <p className="mt-2 text-[11px] bub-muted">
                      {t({ ta: "இது சட்டத் தகவல், ஆலோசனை அல்ல.", en: "This is legal information, not advice.", te: "ఇది చట్ట సమాచారం, సలహా కాదు." })}
                    </p>
                    <HelplineNote ctx={ctx} />
                  </>
                )
              ) : turn.result?.kind === "answer" ? (
                <>
                  <ol className="space-y-2">
                    {turn.result.a.steps.map((s, i) => {
                      const src = SECTIONS[s.cite];
                      return (
                        <li key={i} className="flex gap-2">
                          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bub-bg-accent-soft font-mono text-[10px] bub-accent">{i + 1}</span>
                          <span>
                            {t(s.text)}{" "}
                            <PageChip book={src.title} page={src.locator} active={section === src.id} onOpen={() => setSection(src.id)} />
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Pill tone="ok" title={t({ ta: "ஒவ்வொரு மேற்கோளும் சேமித்த சட்ட உரையுடன் பொருந்தியது", en: "Every cited section was matched to stored Act text", te: "ప్రతి ఉల్లేఖనం నిల్వ చేసిన చట్ట పాఠంతో సరిపోలింది" })}>
                      {t({ ta: "100% பொருந்தியது", en: "100% matched", te: "100% సరిపోలింది" })}
                    </Pill>
                    <SampleTag lang={lang} />
                  </div>
                  <p className="mt-2 text-[11px] bub-muted">
                    {t({ ta: "இது சட்டத் தகவல், ஆலோசனை அல்ல.", en: "This is legal information, not advice.", te: "ఇది చట్ట సమాచారం, సలహా కాదు." })}
                  </p>
                </>
              ) : (
                <HandoffCard
                  title={
                    lang === "en"
                      ? "I don't know"
                      : `${t({ ta: "எனக்கு உறுதியாகத் தெரியவில்லை", en: "I don't know", te: "నాకు ఖచ్చితంగా తెలియదు" })} · I don't know`
                  }
                  reason={
                    turn.result?.kind === "advice"
                      ? t({
                          ta: "இது உங்கள் வழக்குக்கான ஆலோசனை அல்லது உத்தி. நியாயா சட்டம் என்ன சொல்கிறது என்பதை மட்டுமே விளக்கும்.",
                          en: "This asks for advice or strategy on your case. Nyaya only explains what the law says.",
                          te: "ఇది మీ కేసుపై సలహా లేదా వ్యూహం అడుగుతోంది. న్యాయ చట్టం ఏమి చెబుతుందో మాత్రమే వివరిస్తుంది.",
                        })
                      : t({
                          ta: "ஏற்றப்பட்ட எந்தச் சட்டப் பிரிவுடனும் இதைப் பொருத்த முடியவில்லை, அதனால் சொல்ல மாட்டேன்.",
                          en: "I can't match this to a section of a loaded Act, so I won't state it.",
                          te: "లోడ్ చేసిన ఏ చట్ట సెక్షన్‌తోనూ దీన్ని సరిపోల్చలేకపోయాను, కాబట్టి చెప్పను.",
                        })
                  }
                  who={t({ ta: "மாவட்ட சட்டப் பணிகள் ஆணைக் குழு", en: "District Legal Services Authority", te: "జిల్లా న్యాయ సేవల ప్రాధికార సంస్థ" })}
                  lang={lang}
                >
                  <p className="text-xs bub-muted">
                    {t({ ta: "NALSA உதவி எண்", en: "NALSA helpline", te: "NALSA సహాయ నంబర్" })}:{" "}
                    <span className="font-mono bub-ink">15100</span>
                  </p>
                </HandoffCard>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {ASK_CHIPS.map((c) => (
          <button key={c.en} type="button" onClick={() => ask(t(c))} className="min-h-9 rounded-full border bub-edge px-3 text-left text-xs bub-muted bub-hover-edge-accent bub-hover-ink">
            {t(c)}
          </button>
        ))}
      </div>
      <div className="mt-3 border-t bub-edge pt-3">
        <Composer onSend={ask} placeholder={placeholder} lang={lang} />
      </div>
    </Panel>
  );
}

function Citation({ ctx }: { ctx: ModuleContext }) {
  const { t } = ctx;
  const [id] = useSection();
  const s = id ? SECTIONS[id] : null;
  return (
    <Panel eyebrow={t({ ta: "மேற்கோள்", en: "Citation", te: "ఉల్లేఖనం" })} title={s ? `${s.title} · ${s.locator}` : t({ ta: "பிரிவு திறக்கப்படவில்லை", en: "No section open", te: "సెక్షన్ తెరవలేదు" })}>
      {s ? (
        <div className="space-y-2">
          <SourceCard n={1} source={s} />
          <p className="text-[11px] bub-muted">
            {t({ ta: "மேற்கோள் சரிபார்ப்பி: பிரிவு சேமித்த சட்ட உரையில் உள்ளது.", en: "Citation verifier: the section exists in the stored Act text.", te: "ఉల్లేఖన తనిఖీ: సెక్షన్ నిల్వ చేసిన చట్ట పాఠంలో ఉంది." })}
          </p>
        </div>
      ) : (
        <p className="text-sm bub-muted">{t({ ta: "பதிலில் உள்ள பிரிவுச் சுட்டியை அழுத்துங்கள்.", en: "Press a section chip in an answer.", te: "సమాధానంలోని సెక్షన్ చిప్ నొక్కండి." })}</p>
      )}
    </Panel>
  );
}

/* ---------------------------------------------- document explainer */

function Explain({ ctx }: { ctx: ModuleContext }) {
  const { t, lang } = ctx;
  const [loaded, setLoaded] = useShared("nyaya.agreement", false);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [openClause, setOpenClause] = useState<number | null>(null);
  const a = AGREEMENT;
  const clause = (n: number) => a.clauses.find((c) => c.n === n)!;
  const chip = (n: number) => (
    <PageChip book={t(a.title)} page={`cl. ${n}`} active={openClause === n} onOpen={() => setOpenClause(openClause === n ? null : n)} />
  );
  const exportIcs = () => {
    const ev = a.dates
      .map(
        (d) =>
          `BEGIN:VEVENT\r\nUID:${d.iso}-${d.clause}@nyaya.yazhi.dev\r\nDTSTAMP:20261103T000000Z\r\nDTSTART;VALUE=DATE:${d.iso}\r\n${d.monthly ? "RRULE:FREQ=MONTHLY;COUNT=11\r\n" : ""}SUMMARY:${d.what.en} (clause ${d.clause}) — [Sample] Shop lease\r\nEND:VEVENT`,
      )
      .join("\r\n");
    download("sample-shop-lease-deadlines.ics", "text/calendar", `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Yazhi//Nyaya//EN\r\n${ev}\r\nEND:VCALENDAR\r\n`);
    ctx.log("Exported deadlines (.ics) from [Sample] Shop lease");
  };
  return (
    <Panel accentEdge eyebrow={t({ ta: "ஆவண விளக்கம்", en: "Document explainer", te: "పత్రం వివరణ" })} title={loaded ? t(a.title) : t({ ta: "ஒரு ஒப்பந்தத்தைப் பதிவேற்றுங்கள்", en: "Upload an agreement", te: "ఒప్పందాన్ని అప్‌లోడ్ చేయండి" })} actions={<SampleTag lang={lang} />}>
      {!loaded ? (
        <div className="space-y-3">
          <UploadCard
            title={t({ ta: "PDF அல்லது படம்", en: "A PDF or a photo", te: "PDF లేదా ఫోటో" })}
            hint={t({ ta: "டெமோ முறையில் மாதிரி ஒப்பந்தம் மட்டுமே விளக்கப்படும்; உங்கள் கோப்பு இந்த உலாவியை விட்டு வெளியேறாது.", en: "In demo mode only the sample agreement is explained; your file never leaves this browser.", te: "డెమోలో నమూనా ఒప్పందం మాత్రమే వివరించబడుతుంది; మీ ఫైల్ ఈ బ్రౌజర్ దాటదు." })}
            accept=".pdf,image/*"
            items={items}
            labels={{ choose: t({ ta: "கோப்புகளைத் தேர்ந்தெடு", en: "Choose files", te: "ఫైళ్లను ఎంచుకోండి" }), tickFirst: t({ ta: "முதலில் மேலே உள்ள பெட்டியைத் தேர்வு செய்யுங்கள்", en: "Tick the box above to choose files", te: "ముందుగా పై పెట్టెను ఎంచుకోండి" }) }}
            onFiles={(fs) => setItems(fs.map((f, i) => ({ id: `${i}`, name: f.name, size: f.size, status: "rejected", note: "demo: sample only" })))}
            consent={t({ ta: "இந்த ஆவணத்தைப் பகிர அதன் உரிமையாளரின் ஒப்புதல் உள்ளது; அமர்வு முடிந்ததும் அது நீக்கப்படும்.", en: "The person this document belongs to agrees to share it; it is deleted when the session ends.", te: "ఈ పత్రం యజమాని దీనిని పంచుకోవడానికి అంగీకరించారు; సెషన్ ముగిసినప్పుడు తొలగించబడుతుంది." })}
          />
          <button
            type="button"
            onClick={() => {
              setLoaded(true);
              ctx.log("Explained [Sample] Shop lease agreement", [a.file]);
            }}
            className="min-h-11 rounded-full border bub-edge-accent px-4 text-sm bub-accent hover:bub-bg-accent-soft"
          >
            {t({ ta: "மாதிரி ஒப்பந்தத்தைப் பயன்படுத்து", en: "Use the sample agreement", te: "నమూనా ఒప్పందాన్ని ఉపయోగించండి" })}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <p className="rounded-lg border bub-edge-info bub-bg-info-soft p-3 text-xs bub-ink">
            {t({ ta: "இந்த ஆவணம் கையெழுத்திடப் பாதுகாப்பானதா என்று நியாயா சொல்லாது. கவனிக்க வேண்டியவற்றைக் காட்டும்.", en: "Nyaya won't tell you whether this is safe to sign. It shows what to look at.", te: "ఇది సంతకం చేయడానికి సురక్షితమో న్యాయ చెప్పదు. ఏమి చూడాలో చూపిస్తుంది." })}
          </p>
          <section>
            <h4 className="mb-2 text-[11px] font-semibold bub-muted">{t({ ta: "கவனிக்க வேண்டிய பிரிவுகள்", en: "Flagged clauses", te: "గుర్తించిన నిబంధనలు" })} · {a.flags.length}</h4>
            <ul className="space-y-2">
              {a.flags.map((f) => (
                <li key={f.clause} className="rounded-lg border bub-edge-accent bub-bg-accent-soft p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold bub-ink">{t(clause(f.clause).heading)}</span>
                    {chip(f.clause)}
                  </div>
                  <p className="mt-1 bub-muted">{t(f.why)}</p>
                  {openClause === f.clause && (
                    <blockquote className="mt-2 border-l-2 bub-edge-accent pl-3 bub-ink">
                      <span className="font-mono text-[10px] bub-muted">cl. {f.clause} · {t({ ta: "மூலம்", en: "source", te: "మూలం" })}</span>
                      <br />
                      {t(clause(f.clause).text)}
                    </blockquote>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <h4 className="mb-2 text-[11px] font-semibold bub-muted">{t({ ta: "தரப்பினர்", en: "Parties", te: "పక్షాలు" })}</h4>
              <p className="text-sm bub-ink">{t(clause(1).text)}</p>
              <div className="mt-1">{chip(1)}</div>
            </div>
            <div>
              <h4 className="mb-2 text-[11px] font-semibold bub-muted">{t({ ta: "தொகைகள் (மூலத்திலிருந்து அப்படியே)", en: "Money (copied exactly)", te: "మొత్తాలు (యథాతథంగా)" })}</h4>
              <ul className="space-y-1 text-sm">
                {a.money.map((m) => (
                  <li key={m.clause} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="bub-muted">{t(m.what)}</span>
                    <span className="flex items-center gap-2 font-mono bub-ink">
                      {m.amount} {chip(m.clause)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 text-[11px] font-semibold bub-muted">{t({ ta: "கடமைகள்", en: "Obligations", te: "బాధ్యతలు" })}</h4>
              <ul className="space-y-1 text-sm">
                {a.obligations.map((o, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="bub-ink">
                      <span className="bub-muted">{t(o.who)}:</span> {t(o.what)}
                    </span>
                    {chip(o.clause)}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 text-[11px] font-semibold bub-muted">{t({ ta: "தேதிகள்", en: "Dates", te: "తేదీలు" })}</h4>
              <ul className="space-y-1 text-sm">
                {a.dates.map((d) => (
                  <li key={d.iso} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="bub-muted">{t(d.what)}</span>
                    <span className="flex items-center gap-2 font-mono bub-ink">
                      {d.date} {chip(d.clause)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          {openClause !== null && !a.flags.some((f) => f.clause === openClause) && (
            <blockquote className="rounded-lg border-l-2 bub-edge-accent bub-bg-1 p-3 text-sm bub-ink">
              <span className="font-mono text-[10px] bub-muted">cl. {openClause} · {t(clause(openClause).heading)}</span>
              <br />
              {t(clause(openClause).text)}
            </blockquote>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportIcs} className="min-h-11 rounded-full bub-bg-accent px-5 text-sm font-semibold bub-on-accent bub-hover-bg-accent">
              {t({ ta: "காலக்கெடுக்கள் (.ics)", en: "Export deadlines (.ics)", te: "గడువులు (.ics)" })}
            </button>
            <button
              type="button"
              onClick={() => {
                setLoaded(false);
                setOpenClause(null);
                ctx.log("Deleted [Sample] Shop lease from the session");
              }}
              className="min-h-11 rounded-full border bub-edge px-5 text-sm bub-muted bub-hover-edge-danger bub-hover-ink"
            >
              {t({ ta: "அமர்விலிருந்து நீக்கு", en: "Delete from session", te: "సెషన్ నుండి తొలగించు" })}
            </button>
          </div>
        </div>
      )}
    </Panel>
  );
}

function LegalNotice({ ctx }: { ctx: ModuleContext }) {
  return <Disclaimer lang={ctx.lang} />;
}

export const NYAYA_MODULES: Record<string, ModuleDef> = {
  "nyaya.ask": { id: "nyaya.ask", title: { ta: "சட்டக் கேள்வி", en: "Cited Q&A", te: "ఉల్లేఖన ప్రశ్నోత్తరాలు" }, about: { ta: "பிரிவுச் சுட்டியுடன் படிகள்", en: "Numbered steps with section chips", te: "సెక్షన్ చిప్‌లతో దశలు" }, component: Ask },
  "nyaya.citation": { id: "nyaya.citation", title: { ta: "மேற்கோள் பலகை", en: "Citation panel", te: "ఉల్లేఖన ప్యానెల్" }, about: { ta: "திறந்த பிரிவு", en: "The section a chip opened", te: "తెరిచిన సెక్షన్" }, component: Citation },
  "nyaya.lsa": { id: "nyaya.lsa", title: { ta: "சட்ட உதவித் தொடர்பு", en: "Legal-aid contacts", te: "న్యాయ సహాయ సంప్రదింపులు" }, about: { ta: "TN, தெலங்கானா, NALSA", en: "TN, Telangana and NALSA", te: "TN, తెలంగాణ, NALSA" }, component: LegalAid },
  "nyaya.explain": { id: "nyaya.explain", title: { ta: "ஆவண விளக்கம்", en: "Document explainer", te: "పత్రం వివరణ" }, about: { ta: "தொகை, தேதி, கவனப் பிரிவுகள்", en: "Money, dates and flagged clauses", te: "మొత్తాలు, తేదీలు, నిబంధనలు" }, component: Explain },
  "nyaya.deadlines": { id: "nyaya.deadlines", title: { ta: "காசோலைக் காலக்கெடு", en: "Cheque-bounce dates", te: "చెక్ బౌన్స్ గడువులు" }, about: { ta: "அறிவிப்பு, புகார் நாட்கள்", en: "Notice and complaint dates", te: "నోటీసు, ఫిర్యాదు తేదీలు" }, component: Deadlines },
  "nyaya.eligibility": { id: "nyaya.eligibility", title: { ta: "தகுதிச் சோதனை", en: "Eligibility check", te: "అర్హత పరీక్ష" }, about: { ta: "எங்கும் சேமிக்கப்படாது", en: "Stored nowhere", te: "ఎక్కడా నిల్వ కాదు" }, component: Eligibility },
  "nyaya.draft": { id: "nyaya.draft", title: { ta: "அறிவிப்பு வரைவு", en: "Notice draft", te: "నోటీసు ముసాయిదా" }, about: { ta: "வழக்கறிஞர் மதிப்பாய்வுக்கு", en: "For advocate review, as .doc", te: "న్యాయవాది సమీక్ష కోసం" }, component: Draft },
  "nyaya.disclaimer": { id: "nyaya.disclaimer", title: { ta: "சட்ட அறிவிப்பு", en: "Legal notice", te: "చట్ట నోటీసు" }, about: { ta: "தகவல், ஆலோசனை அல்ல", en: "Information, not advice", te: "సమాచారం, సలహా కాదు" }, component: LegalNotice },
};
