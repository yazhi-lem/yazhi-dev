"use client";
/** Home: one question to start, the lesson you stopped in, the shelf, and
    what you asked last. Every row opens a real screen with the same state the
    rest of the app uses.

    DRAFT: the Tamil added for the due-questions row has no native-speaker
    sign-off yet. */
import { useState } from "react";
import { dueQuestions, localDay } from "../../revision";
import { CHAPTERS, NOTEBOOKS, QUIZ, SUGGESTIONS } from "../../samples";
import { chaptersOf, notebookOf, pagesOf } from "../data";
import { useGuru } from "../GuruApp";
import { Btn, Card, Chip, Composer, Cover, Grid, List, Meter, Notice, Row, Sec, Tile, WORDS, many } from "../kit";

export function Home() {
  const { t, go, progress, history, notebook, missed } = useGuru();
  const [q, setQ] = useState("");

  const inProgress = CHAPTERS.filter((c) => (progress[c.id] ?? 0) > 0 && (progress[c.id] ?? 0) < 1);
  const resume = (inProgress.length > 0 ? inProgress : CHAPTERS).slice(0, 2);
  const recent = history.filter((h) => h.kind !== "quiz").slice(-3).reverse();

  const dueNow = dueQuestions(missed, localDay(new Date()), (id) => QUIZ.some((q) => q.id === id)).length;

  const ask = () => {
    const text = q.trim();
    if (!text) return;
    go("ask", { q: text });
  };

  return (
    <div className="g-stack">
      <Card tone="tint" labelledBy="home-ask">
        <Sec
          id="home-ask"
          icon="ask"
          kicker={t({ ta: "இன்றைய கேள்வி", en: "Today's question" })}
          title={t({ ta: "உங்கள் குருநூல்களில் இருந்து கேளுங்கள்", en: "Ask from your GuruBooks" })}
          sub={t({ ta: "தமிழ் அல்லது ஆங்கிலம் — பதில் அதன் பக்கத்துடன் வரும்.", en: "In Tamil or English — the answer always comes with its page." })}
        />
        <Composer
          value={q}
          onChange={setQ}
          onSubmit={ask}
          label={t({ ta: "உங்கள் கேள்வி", en: "Your question" })}
          action={
            <Btn tone="go" type="submit" disabled={!q.trim()} className="bub-pair__go">
              {t({ ta: "கேள்", en: "Ask" })}
            </Btn>
          }
        />
        <div>
          <p className="bub-foot" style={{ marginBottom: "0.5rem" }}>
            {t({ ta: "பரிந்துரை", en: "Try one" })}
          </p>
          <div className="bub-pair" role="list">
            {SUGGESTIONS.slice(0, 3).map((s) => (
              <Btn key={s.en} size="sm" role="listitem" onClick={() => go("ask", { q: t(s) })}>
                {t(s)}
              </Btn>
            ))}
          </div>
        </div>
      </Card>

      {dueNow > 0 && (
        <Notice icon="history" title={t({ ta: "இன்று மீண்டும் பார்க்க வேண்டியவை", en: "Due for another look today" })}>
          {many(dueNow, t, WORDS.questions)} · {t({ ta: "முன்பு தவறியவை.", en: "ones you missed before." })}{" "}
          <Btn size="sm" tone="go" onClick={() => go("practice")}>
            {t({ ta: "பயிற்சிக்குச் செல்", en: "Go to practice" })}
          </Btn>
        </Notice>
      )}

      <Card labelledBy="home-continue">
        <Sec
          id="home-continue"
          icon="practice"
          kicker={t({ ta: "தொடருங்கள்", en: "Continue" })}
          title={t({ ta: "நிறுத்திய இடத்திலிருந்து", en: "Pick up where you stopped" })}
          action={
            <Btn size="sm" onClick={() => go("books", { book: notebook })}>
              {t({ ta: "எல்லா அத்தியாயங்களும்", en: "All chapters" })}
            </Btn>
          }
        />
        <List>
          {resume.map((chapter) => {
            const nb = notebookOf(chapter.notebook);
            const pages = pagesOf(chapter);
            const done = progress[chapter.id] ?? 0;
            return (
              <Row
                key={chapter.id}
                leading={<Cover code={nb.code} colour={nb.cover} />}
                title={t(chapter.title)}
                meta={
                  <>
                    {t(chapter.unit)} · {many(pages.length, t, WORDS.pages)}
                    {done > 0 && (
                      <span style={{ display: "block", marginTop: "0.5rem" }}>
                        <Meter value={done} label={`${t(chapter.title)} — ${Math.round(done * 100)}%`} />
                      </span>
                    )}
                  </>
                }
              >
                <Btn tone={done > 0 ? "go" : "soft"} size="sm" onClick={() => go("books", { book: chapter.notebook, chapter: chapter.id })}>
                  {done > 0 ? t({ ta: "தொடர்", en: "Resume" }) : t({ ta: "திற", en: "Open" })}
                </Btn>
              </Row>
            );
          })}
        </List>
      </Card>

      <Card labelledBy="home-shelf">
        <Sec
          id="home-shelf"
          icon="book"
          kicker={t({ ta: "அலமாரி", en: "On your shelf" })}
          title={t({ ta: "உங்கள் நூல்கள்", en: "Your books" })}
          sub={t({ ta: "அங்கீகரிக்கப்பட்ட பக்கங்களிலிருந்து மட்டுமே பதிலும் பயிற்சியும்.", en: "Answers and practice come only from approved pages." })}
        />
        <Grid>
          {NOTEBOOKS.map((nb) => {
            const ready = nb.state === "ready";
            const chapters = chaptersOf(nb.id);
            return (
              <li key={nb.id}>
                <Tile onClick={() => go("books", { book: nb.id })} aria-describedby={ready ? undefined : `${nb.id}-state`}>
                  <Cover code={nb.code} colour={nb.cover} size={56} />
                  <span className="bub-tile__title">{t(nb.title)}</span>
                  <span className="bub-tile__meta">
                    {ready ? many(chapters.length, t, WORDS.chapters) : t({ ta: "பக்கங்கள் தயாராகின்றன", en: "Pages are being indexed" })}
                  </span>
                  {ready ? (
                    <Chip tone="go" icon="practice">
                      {t({ ta: "தயார்", en: "Ready" })}
                    </Chip>
                  ) : (
                    <span id={`${nb.id}-state`}>
                      <Chip icon="history">{t({ ta: "தயாராகிறது", en: "Indexing" })}</Chip>
                    </span>
                  )}
                </Tile>
              </li>
            );
          })}
        </Grid>
      </Card>

      {recent.length > 0 && (
        <Card labelledBy="home-recent">
          <Sec id="home-recent" icon="history" kicker={t({ ta: "சமீபத்தியவை", en: "Recent" })} title={t({ ta: "நீங்கள் கேட்டவை", en: "What you asked" })} />
          <List>
            {recent.map((item) => (
              <Row
                key={item.id}
                title={item.q}
                meta={
                  <>
                    {notebookOf(item.notebook).code} ·{" "}
                    {item.kind === "answered"
                      ? t({ ta: "குறிப்புகளில் இருந்து பதில்", en: "Answered from the notes" })
                      : t({ ta: "குறிப்புகளில் இல்லை", en: "Not in the notes" })}
                  </>
                }
              >
                <Btn size="sm" onClick={() => go("ask", { q: item.q })}>
                  {t({ ta: "மீண்டும் கேள்", en: "Ask again" })}
                </Btn>
              </Row>
            ))}
          </List>
        </Card>
      )}

      <p className="bub-foot">
        {t({ ta: "உங்கள் கேள்விகளும் படிப்பும் இந்தச் சாதனத்தில் மட்டுமே சேமிக்கப்படுகின்றன.", en: "Your questions and reading progress stay on this device only." })}
      </p>
    </div>
  );
}
