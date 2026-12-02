"use client";
/** GuruBooks: the shelf, one book's chapters, and the reading screen.
    Reading updates the same progress the home screen resumes from. */
import { useId, useMemo, useState } from "react";
import { NOTEBOOKS, sourceById } from "../../samples";
import { chapterOf, chaptersOf, notebookOf, pagesOf, sourceCount } from "../data";
import { useGuru } from "../GuruApp";
import { Btn, Card, Chip, Cover, Meter, Sec, WORDS, many } from "../kit";
import { Icon } from "@yazhi/workspace";

const P = {
  search: { ta: "புத்தகம் அல்லது அத்தியாயம் தேடு", en: "Search a book or a chapter" },
  books: { ta: "உங்கள் நூல்கள்", en: "Your books" },
  booksSub: { ta: "ஒவ்வொரு புத்தகமும் அதன் அத்தியாயங்களுடன்.", en: "Every book opens into its chapters." },
  noBooks: { ta: "இந்தத் தேடலுக்கு புத்தகம் இல்லை.", en: "No book matches that search." },
  all: { ta: "அனைத்தும்", en: "All" },
  chapters: { ta: "அத்தியாயங்கள்", en: "Chapters" },
  pages: { ta: "பக்கங்கள்", en: "pages" },
  read: { ta: "படித்தது", en: "Read" },
  previous: { ta: "முந்தைய பக்கம்", en: "Previous page" },
  finish: { ta: "முடி", en: "Finish" },
  next: { ta: "அடுத்து", en: "Next" },
  resume: { ta: "தொடர்", en: "Resume" },
  open: { ta: "திற", en: "Open" },
  new: { ta: "புதியது", en: "New" },
  locked: { ta: "ஆசிரியர் ஒப்புதலுக்குப் பின்", en: "After teacher approval" },
  back: { ta: "பின்செல்", en: "Back" },
  askPage: { ta: "இந்தப் பக்கத்தைக் கேள்", en: "Ask about this page" },
  highlight: { ta: "குறி", en: "Highlight" },
  textSize: { ta: "எழுத்தின் அளவு", en: "Text size" },
  page: { ta: "பக்கம்", en: "Page" },
  unit: { ta: "இந்த அலகு", en: "This unit" },
  start: { ta: "தொடங்கு", en: "Start" },
  askAdd: { ta: "புதிய புத்தகத்தைச் சேர்க்க ஆசிரியரிடம் கேளுங்கள்.", en: "Ask a teacher to add a new book." },
  reading: { ta: "வாசிப்பு", en: "Reading" },
  approved: { ta: "ஆசிரியர் ஒப்புதல்", en: "Teacher approved" },
  progress: { ta: "படித்தது", en: "Read" },
};

export function Books({ book, chapter, page }: { book?: string; chapter?: string; page?: string }) {
  const { t, lang, progress, markRead, go, scale, setScale, notebook, setNotebook } = useGuru();
  // The address is the initial view; opening a book or a page only overrides
  // it until the next navigation, so no effect has to sync them.
  const fromAddress = useMemo(() => {
    const chapterMeta = chapter ? chapterOf(chapter) : undefined;
    const at = page ? Number(page) : 0;
    return {
      book: chapterMeta?.notebook ?? book,
      chapter: chapterMeta?.id,
      page: Number.isFinite(at) ? Math.max(0, at) : 0,
    };
  }, [book, chapter, page]);
  const [opened, setOpened] = useState<{ book?: string; chapter?: string; page: number } | null>(null);
  const state = opened ?? fromAddress;
  const bookId = state.book;
  const chapterId = state.chapter;
  const pageIndex = state.page;
  const [query, setQuery] = useState("");
  const searchId = useId();

  const openChapter = (nb: string, id: string, at = 0) => {
    setOpened({ book: nb, chapter: id, page: at });
    if (nb !== notebook) setNotebook(nb);
  };
  const setBookId = (id?: string) => setOpened({ book: id, page: 0 });
  const setChapterId = (id?: string) => setOpened({ book: bookId, chapter: id, page: 0 });
  const setPageIndex = (i: number) => setOpened({ book: bookId, chapter: chapterId, page: i });

  const shelf = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NOTEBOOKS;
    return NOTEBOOKS.filter((n) => t(n.title).toLowerCase().includes(q) || chaptersOf(n.id).some((c) => t(c.title).toLowerCase().includes(q)));
  }, [query, t]);

  /* ------------------------------------------------------------- reader */
  const active = chapterId ? chapterOf(chapterId) : undefined;
  if (active) {
    const pages = pagesOf(active);
    const index = Math.min(pageIndex, pages.length - 1);
    const cite = pages[index];
    const nb = notebookOf(active.notebook);
    const turn = (step: number) => {
      const next = index + step;
      if (next < 0) return;
      if (next >= pages.length) {
        markRead(active.id, pages.length - 1, pages.length);
        setChapterId(undefined);
        return;
      }
      setPageIndex(next);
      markRead(active.id, next, pages.length);
    };
    return (
      <div className="g-stack">
        <Card labelledBy="reader-title">
          <Sec
            id="reader-title"
            icon="book"
            kicker={t(active.unit)}
            title={t(active.title)}
            sub={`${many(pages.length, t, WORDS.pages)} · ${t(nb.title)}`}
            action={
              <Btn size="sm" onClick={() => setChapterId(undefined)}>
                <Icon name="back" size={16} />
                {t(P.chapters)}
              </Btn>
            }
          />
          <div className="g-reader">
            <p className="g-sec__kicker">
              {t(cite.heading)} · {t(P.page)} {index + 1} / {pages.length}
            </p>
            <p className={lang === "ta" ? "g-reader__ta" : "g-reader__en"} lang={lang}>
              {t(cite.span)}
            </p>
          </div>
          <div className="g-reader__tools">
            <div className="g-seg" role="group" aria-label={t(P.textSize)}>
              <button type="button" aria-label={t({ ta: "சிறிய எழுத்து", en: "Smaller text" })} onClick={() => setScale(Math.max(0.9, Math.round((scale - 0.1) * 10) / 10))}>
                A−
              </button>
              <button type="button" aria-label={t({ ta: "பெரிய எழுத்து", en: "Larger text" })} onClick={() => setScale(Math.min(1.4, Math.round((scale + 0.1) * 10) / 10))}>
                A+
              </button>
            </div>
            <Btn size="sm" onClick={() => go("ask", { q: t(cite.heading) })}>
              {t(P.askPage)}
            </Btn>
          </div>
          <div className="g-pagebar">
            <Btn size="sm" onClick={() => turn(-1)} disabled={index === 0}>
              <Icon name="back" size={16} />
              {t(P.previous)}
            </Btn>
            <Chip>
              {index + 1} / {pages.length}
            </Chip>
            <Btn size="sm" tone="go" onClick={() => turn(1)}>
              {index + 1 === pages.length ? t(P.finish) : t(P.next)}
            </Btn>
          </div>
        </Card>
        <Card labelledBy="reader-onpage">
          <Sec id="reader-onpage" icon="practice" kicker={t(P.approved)} title={t({ ta: "இந்தப் பக்கம் சரிபார்க்கப்பட்டது", en: "This page is checked" })} />
          <p className="g-row__meta">
            {sourceById(cite.source).name} · {t(P.page)} {cite.page}
          </p>
          <p className="g-foot">{t({ ta: "முன்னேற்றம் இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படுகிறது.", en: "Progress is saved on this device only." })}</p>
        </Card>
      </div>
    );
  }

  /* -------------------------------------------------------------- a book */
  if (bookId) {
    const nb = notebookOf(bookId);
    const chapters = chaptersOf(bookId);
    const ready = nb.state === "ready";
    return (
      <div className="g-split">
        <div className="g-stack">
          <Card labelledBy="book-title">
            <Sec
              id="book-title"
              kicker={t({ ta: "குருநூல்", en: "GuruBook" })}
              title={t(nb.title)}
              sub={`${nb.code} · ${nb.faculty} · ${sourceCount(nb.id)} ${t(P.pages)}`}
              action={
                <div className="g-pair">
                  <Btn size="sm" onClick={() => setBookId(undefined)}>
                    <Icon name="back" size={16} />
                    {t({ ta: "அலமாரி", en: "Shelf" })}
                  </Btn>
                  {ready ? <Chip tone="go" icon="practice">{t({ ta: "தயார்", en: "Ready" })}</Chip> : <Chip icon="history">{t({ ta: "தயாராகிறது", en: "Indexing" })}</Chip>}
                </div>
              }
            />
            <ul className="g-list">
              {chapters.map((c, i) => {
                const pages = pagesOf(c);
                const done = progress[c.id] ?? 0;
                const state = done >= 1 ? "read" : done > 0 ? "progress" : "new";
                return (
                  <li key={c.id} className="g-row">
                    <span
                      aria-hidden
                      style={{
                        display: "grid",
                        placeItems: "center",
                        width: "2.25rem",
                        height: "2.25rem",
                        borderRadius: "50%",
                        background: "var(--g-tint)",
                        fontWeight: 700,
                        fontSize: "0.9375rem",
                        flex: "none",
                      }}
                    >
                      {i + 1}
                    </span>
                    <div className="g-row__text">
                      <p className="g-row__title">{t(c.title)}</p>
                      <p className="g-row__meta">
                        {t(c.unit)} · {many(pages.length, t, WORDS.pages)}
                      </p>
                      {state === "progress" && (
                        <span style={{ display: "block", marginTop: "0.5rem" }}>
                          <Meter value={done} label={`${t(c.title)} — ${Math.round(done * 100)}%`} />
                        </span>
                      )}
                      {state !== "new" && (
                        <span style={{ display: "inline-flex", marginTop: "0.5rem" }}>
                          <Chip tone={state === "read" ? "go" : undefined} icon={state === "read" ? "practice" : "history"}>
                            {state === "read" ? t(P.read) : `${Math.round(done * 100)}%`}
                          </Chip>
                        </span>
                      )}
                    </div>
                    <Btn size="sm" tone={state === "progress" ? "go" : "soft"} disabled={!ready} onClick={() => openChapter(nb.id, c.id)}>
                      {state === "read" ? t(P.open) : state === "progress" ? t(P.resume) : t(P.open)}
                    </Btn>
                  </li>
                );
              })}
              {chapters.length === 0 && (
                <li className="g-row">
                  <p className="g-row__meta">{t({ ta: "இந்தப் புத்தகத்தின் அத்தியாயங்கள் இன்னும் தயாராகவில்லை.", en: "This book's chapters are still being prepared." })}</p>
                </li>
              )}
            </ul>
          </Card>
          <p className="g-foot">{t(P.askAdd)}</p>
        </div>
        <aside className="g-aside">
          <Card labelledBy="book-unit">
            <Sec id="book-unit" kicker={t(P.unit)} title={t({ ta: "இந்தப் புத்தகத்தில்", en: "In this book" })} />
            <ul className="g-list">
              {chapters.map((c) => (
                <li key={c.id} className="g-row">
                  <div className="g-row__text">
                    <p className="g-row__title">{t(c.title)}</p>
                    <p className="g-row__meta">
                      {many(pagesOf(c).length, t, WORDS.pages)}
                    </p>
                  </div>
                  <Chip>{Math.round((progress[c.id] ?? 0) * 100)}%</Chip>
                </li>
              ))}
            </ul>
            {chapters[0] && (
              <Btn tone="go" onClick={() => openChapter(nb.id, chapters[0].id)} style={{ width: "100%" }}>
                {t(P.start)}
              </Btn>
            )}
          </Card>
        </aside>
      </div>
    );
  }

  /* ------------------------------------------------------------- shelf */
  return (
    <div className="g-stack">
      <Card>
        <div className="g-field">
          <label className="g-label" htmlFor={searchId}>
            {t(P.search)}
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Icon name="ask" size={18} />
            <input id={searchId} className="g-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t(P.search)} />
          </div>
        </div>
      </Card>

      <Card labelledBy="shelf-title">
        <Sec
          id="shelf-title"
          icon="book"
          kicker={t(P.books)}
          title={t(P.booksSub)}
          sub={many(shelf.length, t, WORDS.books)}
        />
        {shelf.length === 0 ? (
          <p className="g-empty">{t(P.noBooks)}</p>
        ) : (
          <ul className="g-grid" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {shelf.map((nb) => {
              const ready = nb.state === "ready";
              const chapters = chaptersOf(nb.id);
              return (
                <li key={nb.id}>
                  <button type="button" className="g-tile" onClick={() => setBookId(nb.id)} aria-describedby={ready ? undefined : `${nb.id}-idx`}>
                    <Cover code={nb.code} colour={nb.cover} size={56} />
                    <span style={{ fontWeight: 700 }}>{t(nb.title)}</span>
                    <span className="g-row__meta">
                      {ready ? many(chapters.length, t, WORDS.chapters) : t({ ta: "பக்கங்கள் வரிசைப்படுத்தப்படுகின்றன", en: "Pages are being indexed" })}
                    </span>
                    {ready ? (
                      <Chip tone="go" icon="practice">
                        {t({ ta: "தயார்", en: "Ready" })}
                      </Chip>
                    ) : (
                      <span id={`${nb.id}-idx`}>
                        <Chip icon="history">{t({ ta: "தயாராகிறது", en: "Indexing" })}</Chip>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="g-foot">{t(P.askAdd)}</p>
      </Card>
    </div>
  );
}
