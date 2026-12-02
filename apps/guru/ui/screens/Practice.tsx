"use client";
/** Practice: a quick quiz with an explanation for every answer, a past paper
    to write against, and one lesson at three depths. The result screen sends
    you back to the exact page you were weakest on. */
import { useId, useMemo, useState } from "react";
import { CHAPTERS, CITES, CLASS_TOPICS, PAST, QUIZ, tierLabel, type Tier } from "../../samples";
import { chapterForCite } from "../data";
import { useGuru } from "../GuruApp";
import { Btn, Card, Chip, Meter, Notice, Sec, Seg, WORDS, many } from "../kit";
import { Icon } from "@yazhi/workspace";

type Tab = "quiz" | "past" | "summary";

const P = {
  tabs: { ta: "பயிற்சி வகைகள்", en: "Kinds of practice" },
  quiz: { ta: "விரைவுத் தேர்வு", en: "Quick quiz" },
  past: { ta: "பழைய வினா", en: "Past paper" },
  summary: { ta: "சுருக்கம்", en: "Summary" },
  question: { ta: "கேள்வி", en: "Question" },
  correct: { ta: "சரி", en: "Right" },
  close: { ta: "அருகில்!", en: "Close!" },
  check: { ta: "பார்", en: "Check" },
  next: { ta: "அடுத்து", en: "Next" },
  stop: { ta: "நிறுத்து", en: "Stop" },
  finished: { ta: "முடிந்தது", en: "Finished" },
  result: { ta: "முடிவு", en: "Result" },
  review: { ta: "மீண்டும் முயற்சி", en: "Try again" },
  weak: { ta: "பலவீனமானவற்றைப் பயிற்சி செய்", en: "Practise weak topics" },
  byTopic: { ta: "தலைப்பு வாரியாக", en: "By topic" },
  revise: { ta: "இவற்றைத் திரும்பிப் படியுங்கள்", en: "Read these again" },
  openPage: { ta: "பக்கத்தைத் திற", en: "Open the page" },
  marks: { ta: "மதிப்பெண்", en: "marks" },
  write: { ta: "உங்கள் விடை", en: "Your answer" },
  outline: { ta: "வரைவைப் பார்", en: "Show the outline" },
  hide: { ta: "வரைவை மறை", en: "Hide the outline" },
  fromNotes: { ta: "குறிப்புகளின் வரைவு", en: "Outline from your notes" },
  depth: { ta: "ஆழம்", en: "Depth" },
  explain: { ta: "விளக்கம்", en: "Why" },
  noExplain: { ta: "விளக்கம் அமைப்புகளில் அணைக்கப்பட்டுள்ளது.", en: "Explanations are turned off in Settings." },
  practiceThis: { ta: "இந்தத் தலைப்பில் பயிற்சி", en: "Practise this topic" },
};

export function Practice({ topic }: { topic?: string }) {
  const { t, tier, setTier, explain, go, record } = useGuru();
  const [tab, setTab] = useState<Tab>("quiz");
  const [focus, setFocus] = useState<string[] | null>(null);
  const items = useMemo(() => {
    const pool = focus ? QUIZ.filter((q) => focus.includes(q.topic)) : QUIZ;
    return topic ? pool.filter((q) => q.topic === topic) : pool;
  }, [topic, focus]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<{ id: string; topic: string; correct: boolean; cite: string }[]>([]);
  const [done, setDone] = useState(false);
  const [, setRound] = useState(0);
  const [pastOpen, setPastOpen] = useState<Record<string, boolean>>({});
  const [pastText, setPastText] = useState<Record<string, string>>({});
  const textBase = useId();

  const current = items[index];
  const total = items.length;
  const score = answers.filter((a) => a.correct).length;

  // Resetting is something a press does, not something an effect watches for.
  const restart = (next?: string[]) => {
    if (next) setFocus(next);
    setIndex(0);
    setPicked(null);
    setChecked(false);
    setAnswers([]);
    setDone(false);
    setRound((r) => r + 1);
  };

  const check = () => {
    if (picked === null || !current) return;
    const correct = picked === current.answer;
    setChecked(true);
    setAnswers((list) => [...list, { id: current.id, topic: current.topic, correct, cite: current.cite }]);
  };

  const advance = () => {
    if (index + 1 >= total) {
      const finalScore = answers.filter((a) => a.correct).length;
      record({ kind: "quiz", notebook: "g4", q: `${t(P.quiz)} — ${total} ${t(P.question)}`, score: finalScore, topic });
      setDone(true);
      return;
    }
    setIndex(index + 1);
    setPicked(null);
    setChecked(false);
  };

  const weakTopics = Array.from(new Set(answers.filter((a) => !a.correct).map((a) => a.topic)));
  // One row per page to re-read, in the order the quiz met it.
  const revisePages = Array.from(
    new Map(
      answers
        .filter((a) => !a.correct)
        .flatMap((a) => {
          const found = chapterForCite(a.cite);
          return found ? ([[a.cite, { cite: a.cite, ...found }]] as const) : [];
        }),
    ).values(),
  );
  const topicRows = Array.from(new Set(answers.map((a) => a.topic))).map((topic) => {
    const mine = answers.filter((a) => a.topic === topic);
    return {
      topic,
      label: CLASS_TOPICS.find((c) => c.id === topic)?.label ?? { ta: topic, en: topic },
      attempted: mine.length,
      correct: mine.filter((a) => a.correct).length,
    };
  });

  /* ----------------------------------------------------------- result */
  if (tab === "quiz" && done) {
    return (
      <div className="g-stack">
        <Seg
          label={t(P.tabs)}
          value={tab}
          onChange={setTab}
          options={[
            { value: "quiz", label: t(P.quiz) },
            { value: "past", label: t(P.past) },
            { value: "summary", label: t(P.summary) },
          ]}
        />
        <Card tone="tint" labelledBy="quiz-result">
          <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", flexWrap: "wrap" }}>
            <span className="g-stat" role="img" aria-label={`${score} / ${total}`}>
              <span className="g-stat__n">
                {score}/{total}
              </span>
              <span className="g-stat__sub">{t(P.correct)}</span>
            </span>
            <div style={{ flex: "1 1 16rem", minWidth: 0 }}>
              <p className="g-sec__kicker">
                <Icon name="practice" size={16} />
                {t(P.finished)}
              </p>
              <h2 className="g-sec__title" style={{ fontSize: "1.5rem" }}>
                {score === total
                  ? t({ ta: "அனைத்தும் சரி — அடுத்த பாடத்துக்குச் செல்லலாம்.", en: "All right — you can move to the next lesson." })
                  : t({ ta: "தவறியவற்றைப் பார்த்து மீண்டும் முயற்சிக்கவும்.", en: "Look at what slipped and try again." })}
              </h2>
              <p className="g-sec__sub">
                {many(total, t, WORDS.questions)} · {t(P.quiz)}
              </p>
            </div>
          </div>
          <div className="g-pair">
            <Btn onClick={() => restart()}>{t(P.review)}</Btn>
            <Btn
              tone="go"
              className="g-pair__go"
              disabled={weakTopics.length === 0}
              onClick={() => restart(weakTopics)}
            >
              {t(P.weak)}
            </Btn>
          </div>
        </Card>

        <Card labelledBy="quiz-topics">
          <Sec id="quiz-topics" icon="practice" kicker={t(P.byTopic)} title={t({ ta: "எங்கே மதிப்பெண்கள் போனது", en: "Where the marks went" })} />
          <div className="g-stack" style={{ gap: "1rem" }}>
            {topicRows.map((row) => {
              const share = row.attempted ? row.correct / row.attempted : 0;
              return (
                <div key={row.topic}>
                  <p className="g-row__meta" style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                    <span>{t(row.label)}</span>
                    <span>
                      {row.correct} / {row.attempted}
                    </span>
                  </p>
                  <Meter value={share} label={`${t(row.label)} — ${Math.round(share * 100)}%`} wait={share < 0.6} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card labelledBy="quiz-revise">
          <Sec id="quiz-revise" icon="book" kicker={t(P.revise)} title={t({ ta: "முதலில் இந்தப் பக்கங்கள்", en: "These pages first" })} />
          {revisePages.length === 0 ? (
            <p className="g-foot">{t({ ta: "திரும்பிப் படிக்க வேண்டிய பக்கம் இல்லை.", en: "Nothing to re-read — every answer was right." })}</p>
          ) : (
            <ul className="g-list">
              {revisePages.slice(0, 3).map((item, i) => (
                <li key={`${item.cite}-${i}`} className="g-row">
                  <span aria-hidden style={{ display: "grid", placeItems: "center", width: "2.25rem", height: "2.25rem", borderRadius: "50%", background: "var(--g-tint)", fontWeight: 700, flex: "none" }}>
                    {i + 1}
                  </span>
                  <div className="g-row__text">
                    <p className="g-row__title">{t(CITES[item.cite].heading)}</p>
                    <p className="g-row__meta">
                      {t(item.chapter.title)} · {t({ ta: "பக்கம்", en: "page" })} {CITES[item.cite].page}
                    </p>
                  </div>
                  <Btn size="sm" onClick={() => go("books", { book: item.chapter.notebook, chapter: item.chapter.id, page: String(item.page) })}>
                    {t(P.openPage)}
                  </Btn>
                </li>
              ))}
            </ul>
          )}
        </Card>
        {focus && (
          <p className="g-foot">{t({ ta: "பலவீனமான தலைப்புகளின் கேள்விகளுடன் புதிய சுற்று தொடங்கியது.", en: "A new round started with the topics you missed." })}</p>
        )}
      </div>
    );
  }

  return (
    <div className="g-stack">
      <Seg
        label={t(P.tabs)}
        value={tab}
        onChange={setTab}
        options={[
          { value: "quiz", label: t(P.quiz) },
          { value: "past", label: t(P.past) },
          { value: "summary", label: t(P.summary) },
        ]}
      />

      {tab === "quiz" && current && (
        <Card labelledBy="quiz-q">
          <Sec
            id="quiz-q"
            icon="practice"
            kicker={`${t(P.question)} ${index + 1} / ${total}`}
            title={t(current.q)}
            sub={t({ ta: "ஒரு விடையைத் தேர்ந்தெடுத்துப் பாருங்கள்.", en: "Choose one answer, then check." })}
          />
          <div className="g-options" role="radiogroup" aria-label={t(P.question)}>
            {current.options.map((option, i) => {
              const isPicked = picked === i;
              const state = checked ? (i === current.answer ? "right" : isPicked ? "wrong" : undefined) : undefined;
              return (
                <button
                  key={option.en}
                  type="button"
                  role="radio"
                  aria-checked={isPicked}
                  disabled={checked}
                  className={`g-option ${state ? `g-option--${state}` : ""}`.trim()}
                  onClick={() => setPicked(i)}
                >
                  <span>{t(option)}</span>
                  {isPicked && !checked && <Icon name="practice" size={18} />}
                  {state === "right" && <Icon name="practice" size={18} />}
                  {state === "wrong" && <Icon name="flag" size={18} />}
                </button>
              );
            })}
          </div>

          {checked && (
            <Notice tone={picked === current.answer ? "go" : undefined} icon={picked === current.answer ? "practice" : "flag"} title={picked === current.answer ? t(P.correct) : t(P.close)}>
              {explain
                ? t(current.why)
                : t(P.noExplain)}{" "}
              <button
                type="button"
                className="g-cite"
                onClick={() => {
                  const found = chapterForCite(current.cite);
                  if (found) go("books", { book: found.chapter.notebook, chapter: found.chapter.id, page: String(found.page) });
                }}
              >
                <Icon name="doc" size={14} />
                {t(P.openPage)}
              </button>
            </Notice>
          )}

          <div className="g-pair">
            <Btn tone="stop" onClick={() => restart()}>
              {t(P.stop)}
            </Btn>
            {checked ? (
              <Btn tone="go" className="g-pair__go" onClick={advance}>
                {index + 1 >= total ? t(P.result) : t(P.next)}
              </Btn>
            ) : (
              <Btn tone="go" className="g-pair__go" disabled={picked === null} onClick={check}>
                {t(P.check)}
              </Btn>
            )}
          </div>
        </Card>
      )}

      {tab === "past" && (
        <Card labelledBy="past-title">
          <Sec
            id="past-title"
            icon="desk"
            kicker={t(P.past)}
            title={t({ ta: "எழுதிப் பாருங்கள், பின் ஒப்பிடுங்கள்", en: "Write an answer, then compare" })}
            sub={t({ ta: "குறிப்புகளின் வரைவு உங்கள் விடையைச் சரிபார்க்க உதவும்.", en: "The outline from your notes is the check, not the model answer." })}
          />
          <ul className="g-list">
            {PAST.map((paper) => {
              const open = !!pastOpen[paper.id];
              const id = `${textBase}-${paper.id}`;
              return (
                <li key={paper.id} className="g-row" style={{ display: "block" }}>
                  <div className="g-row__text">
                    <p className="g-row__title">
                      {paper.q} · {paper.paper}
                    </p>
                    <p className="g-row__meta">
                      {t(paper.text)} · {t(paper.marks)}
                    </p>
                  </div>
                  <div className="g-field" style={{ marginTop: "0.75rem" }}>
                    <label className="g-label" htmlFor={id}>
                      {t(P.write)}
                    </label>
                    <textarea id={id} className="g-textarea" value={pastText[paper.id] ?? ""} onChange={(e) => setPastText((all) => ({ ...all, [paper.id]: e.target.value }))} />
                  </div>
                  <div className="g-pair" style={{ marginTop: "0.75rem" }}>
                    <Btn size="sm" onClick={() => setPastOpen((all) => ({ ...all, [paper.id]: !open }))} aria-expanded={open}>
                      {open ? t(P.hide) : t(P.outline)}
                    </Btn>
                    {open && (
                      <Chip tone="go" icon="practice">
                        {t(P.fromNotes)}
                      </Chip>
                    )}
                  </div>
                  {open && (
                    <ol className="g-list" style={{ marginTop: "0.75rem", paddingLeft: "1.25rem", listStyle: "decimal" }}>
                      {paper.outline.map((point) => (
                        <li key={point.text.en} style={{ padding: "0.35rem 0", color: "var(--g-ink)" }}>
                          {t(point.text)}
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {tab === "summary" && (
        <Card labelledBy="summary-title">
          <Sec
            id="summary-title"
            icon="scale"
            kicker={`${t(P.depth)} · ${t(tierLabel[tier])}`}
            title={t({ ta: "ஒரே பாடம், மூன்று ஆழங்கள்", en: "One lesson, three depths" })}
            sub={t({ ta: "தேர்வு நிலையை மாற்றினால், சுருக்கமும் நுழைவு வினாவும் மாறும்.", en: "Change the exam tier and both the summary and the practice question change." })}
            action={<Seg label={t(P.depth)} value={tier} onChange={(v) => setTier(v as Tier)} options={(["IV", "II", "I"] as Tier[]).map((v) => ({ value: v, label: t(tierLabel[v]) }))} />}
          />
          {CHAPTERS.map((chapter) => {
            const layer = chapter.tiers[tier as Tier];
            return (
              <div key={chapter.id} className="g-stack" style={{ gap: "0.75rem" }}>
                <p className="g-sec__kicker">
                  <Icon name="book" size={16} />
                  {t(chapter.title)}
                </p>
                <ul className="g-list" style={{ listStyle: "disc", paddingLeft: "1.25rem" }}>
                  {layer.note.map((line) => (
                    <li key={line.en} style={{ padding: "0.2rem 0" }}>
                      {t(line)}
                    </li>
                  ))}
                </ul>
                <div className="g-source">
                  {layer.items[0] && <p className="g-source__head">{t(layer.items[0].q)}</p>}
                  {layer.items[0]?.a && <p className="g-source__where">{t(layer.items[0].a)}</p>}
                  <div className="g-pair">
                    <Btn
                      size="sm"
                      onClick={() => {
                        const found = chapterForCite(layer.items[0]?.cite ?? chapter.pages[0]);
                        if (found) go("books", { book: chapter.notebook, chapter: chapter.id, page: String(found.page) });
                      }}
                    >
                      {t(P.openPage)}
                    </Btn>
                    <Btn size="sm" tone="go" onClick={() => go("practice", { topic: chapter.id })}>
                      {t(P.practiceThis)}
                    </Btn>
                  </div>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
