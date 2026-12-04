"use client";
/** GuruBooks: the shelf, one book's chapters, and the reading screen.
    Reading updates the same progress the home screen resumes from. */
import { useEffect, useId, useMemo, useState } from "react";
import { NOTEBOOKS, sourceById } from "../../samples";
import { chapterOf, chaptersOf, notebookOf, pagesOf, sourceCount } from "../data";
import { useGuru } from "../GuruApp";
import { Btn, Card, Chip, Cover, EmptyState, Field, Grid, Input, List, Meter, Notice, Reader, Row, Sec, Seg, Tile, WORDS, many } from "../kit";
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
  add: { ta: "பக்கம் சேர்", en: "Add a page" },
  addTitle: { ta: "ஒரு படம், PDF அல்லது பக்கம்", en: "A page, a photo or a PDF" },
  addSub: { ta: "இந்தச் சாதனத்திலேயே இருக்கும். ஆசிரியர் ஒப்புதல் பெற்ற பிறகே பதில் சொல்லப் பயன்படும்.", en: "It stays on this device. A teacher approves it before it can answer questions." },
  drop: { ta: "இங்கே இழுத்துப் போடுங்கள்", en: "Drop it here" },
  dropHelp: { ta: "PDF, JPG அல்லது PNG · 50 பக்கம் வரை", en: "PDF, JPG or PNG · up to 50 pages" },
  addTo: { ta: "எந்தப் புத்தகம்", en: "Add to" },
  cancel: { ta: "வேண்டாம்", en: "No" },
  upload: { ta: "சேர்", en: "Add" },
  saved: { ta: "சேமிக்கப்பட்டது", en: "Saved" },
  savedBody: { ta: "கோப்பின் பெயர் இந்தச் சாதனத்தில் மட்டும் பட்டியலிடப்பட்டுள்ளது. ஆசிரியர் ஒப்புதல் வந்ததும் பக்கம் தேடலில் சேரும்.", en: "Only the file's name is listed, on this device. Once a teacher approves it, the page joins the search." },
  pending: { ta: "ஆசிரியர் ஒப்புதலுக்குக் காத்திருக்கிறது", en: "Waiting for a teacher" },
  remove: { ta: "நீக்கு", en: "Remove" },
  noUploads: { ta: "இன்று சேர்த்தது எதுவும் இல்லை.", en: "Nothing added today." },
  local: { ta: "கோப்பு உங்கள் சாதனத்தை விட்டு வெளியே போகாது.", en: "The file never leaves your device." },
};

export function Books({ book, chapter, page }: { book?: string; chapter?: string; page?: string }) {
  const { t, lang, progress, markRead, go, scale, setScale, notebook, setNotebook, uploads, addUpload, removeUpload } = useGuru();
  const [bookId, setBookId] = useState<string | undefined>(undefined);
  const [chapterId, setChapterId] = useState<string | undefined>(undefined);
  const [pageIndex, setPageIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [target, setTarget] = useState(notebook);
  const [file, setFile] = useState<File | null>(null);
  const [saved, setSaved] = useState(false);
  const searchId = useId();

  useEffect(() => {
    const c = chapter ? chapterOf(chapter) : undefined;
    const nextBook = c?.notebook ?? book;
    // the address is external state; the screen mirrors it
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBookId(nextBook);
    setChapterId(c?.id);
    const fromPage = page ? Number(page) : 0;
    setPageIndex(Number.isFinite(fromPage) ? Math.max(0, fromPage) : 0);
    if (nextBook && nextBook !== notebook && notebookOf(nextBook).state === "ready") setNotebook(nextBook);
    // only when the address changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book, chapter, page]);

  const shelf = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NOTEBOOKS;
    return NOTEBOOKS.filter((n) => t(n.title).toLowerCase().includes(q) || chaptersOf(n.id).some((c) => t(c.title).toLowerCase().includes(q)));
  }, [query, t]);

  const openChapter = (nb: string, id: string, at = 0) => {
    setBookId(nb);
    setChapterId(id);
    setPageIndex(at);
    if (nb !== notebook) setNotebook(nb);
  };

  /* ---------------------------------------------------------- add a page */
  if (adding) {
    return (
      <div className="g-stack">
        <Card labelledBy="add-title">
          <Sec
            id="add-title"
            icon="upload"
            kicker={t(P.add)}
            title={t(P.addTitle)}
            sub={t(P.addSub)}
            action={
              <Btn size="sm" onClick={() => { setAdding(false); setSaved(false); }}>
                <Icon name="back" size={16} />
                {t(P.back)}
              </Btn>
            }
          />
          <label className="bub-drop">
            <Icon name="upload" size={22} />
            <span className="bub-drop__title">{file ? file.name : t(P.drop)}</span>
            <span className="bub-foot">{t(P.dropHelp)}</span>
            <input
              type="file"
              accept="application/pdf,image/*"
              hidden
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setSaved(false);
              }}
            />
          </label>
          <div className="bub-field">
            <span className="bub-label">{t(P.addTo)}</span>
            <Seg
              label={t(P.addTo)}
              value={target}
              onChange={setTarget}
              options={NOTEBOOKS.filter((n) => n.state === "ready").map((n) => ({ value: n.id, label: t(n.title) }))}
            />
          </div>
          <div className="bub-pair">
            <Btn onClick={() => { setAdding(false); setSaved(false); }}>{t(P.cancel)}</Btn>
            <Btn
              tone="go"
              className="bub-pair__go"
              disabled={!file}
              onClick={() => {
                if (!file) return;
                addUpload({ name: file.name, book: target });
                setFile(null);
                setSaved(true);
              }}
            >
              {t(P.upload)}
            </Btn>
          </div>
          {saved && (
            <Notice tone="go" icon="practice" title={t(P.saved)}>
              {t(P.savedBody)}
            </Notice>
          )}
        </Card>

        <Card labelledBy="add-list">
          <Sec id="add-list" kicker={t({ ta: "இன்று", en: "Today" })} title={t({ ta: "சேர்த்தவை", en: "Added" })} />
          {uploads.length === 0 ? (
            <p className="bub-foot">{t(P.noUploads)}</p>
          ) : (
            <List>
              {uploads.map((u) => (
                <Row key={u.id} title={u.name} meta={notebookOf(u.book).title ? t(notebookOf(u.book).title) : undefined}>
                  <Chip>{t(P.pending)}</Chip>
                  <Btn size="sm" onClick={() => removeUpload(u.id)}>
                    {t(P.remove)}
                  </Btn>
                </Row>
              ))}
            </List>
          )}
          <p className="bub-foot">{t(P.local)}</p>
        </Card>
      </div>
    );
  }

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
          <div className="g-reading">
            <p className="bub-section__kicker">
              {t(cite.heading)} · {t(P.page)} {index + 1} / {pages.length}
            </p>
            <Reader lang={lang}>{t(cite.span)}</Reader>
          </div>
          <div className="bub-pair" style={{ justifyContent: "space-between" }}>
            <div className="bub-seg" role="group" aria-label={t(P.textSize)}>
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
          <p className="bub-row__meta">
            {sourceById(cite.source).name} · {t(P.page)} {cite.page}
          </p>
          <p className="bub-foot">{t({ ta: "முன்னேற்றம் இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படுகிறது.", en: "Progress is saved on this device only." })}</p>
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
                <div className="bub-pair">
                  <Btn size="sm" onClick={() => setBookId(undefined)}>
                    <Icon name="back" size={16} />
                    {t({ ta: "அலமாரி", en: "Shelf" })}
                  </Btn>
                  {ready ? (
                    <Chip tone="go" icon="practice">
                      {t({ ta: "தயார்", en: "Ready" })}
                    </Chip>
                  ) : (
                    <Chip icon="history">{t({ ta: "தயாராகிறது", en: "Indexing" })}</Chip>
                  )}
                </div>
              }
            />
            <List>
              {chapters.map((c, i) => {
                const pages = pagesOf(c);
                const done = progress[c.id] ?? 0;
                const state = done >= 1 ? "read" : done > 0 ? "progress" : "new";
                return (
                  <Row
                    key={c.id}
                    leading={<span className="g-index">{i + 1}</span>}
                    title={t(c.title)}
                    meta={
                      <>
                        {t(c.unit)} · {many(pages.length, t, WORDS.pages)}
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
                      </>
                    }
                  >
                    <Btn size="sm" tone={state === "progress" ? "go" : "soft"} disabled={!ready} onClick={() => openChapter(nb.id, c.id)}>
                      {state === "read" ? t(P.open) : state === "progress" ? t(P.resume) : t(P.open)}
                    </Btn>
                  </Row>
                );
              })}
              {chapters.length === 0 && (
                <Row meta={t({ ta: "இந்தப் புத்தகத்தின் அத்தியாயங்கள் இன்னும் தயாராகவில்லை.", en: "This book's chapters are still being prepared." })} />
              )}
            </List>
          </Card>
          <p className="bub-foot">{t(P.askAdd)}</p>
        </div>
        <aside className="g-aside">
          <Card labelledBy="book-unit">
            <Sec id="book-unit" kicker={t(P.unit)} title={t({ ta: "இந்தப் புத்தகத்தில்", en: "In this book" })} />
            <List>
              {chapters.map((c) => (
                <Row key={c.id} title={t(c.title)} meta={many(pagesOf(c).length, t, WORDS.pages)}>
                  <Chip>{Math.round((progress[c.id] ?? 0) * 100)}%</Chip>
                </Row>
              ))}
            </List>
            {chapters[0] && (
              <Btn tone="go" block onClick={() => openChapter(nb.id, chapters[0].id)}>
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
        <Field label={t(P.search)} htmlFor={searchId}>
          <Input id={searchId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t(P.search)} />
        </Field>
      </Card>

      <Card labelledBy="shelf-title">
        <Sec id="shelf-title" icon="book" kicker={t(P.books)} title={t(P.booksSub)} sub={many(shelf.length, t, WORDS.books)} />
        {shelf.length === 0 ? (
          <EmptyState>{t(P.noBooks)}</EmptyState>
        ) : (
          <Grid>
            {shelf.map((nb) => {
              const ready = nb.state === "ready";
              const chapters = chaptersOf(nb.id);
              return (
                <li key={nb.id}>
                  <Tile onClick={() => setBookId(nb.id)} aria-describedby={ready ? undefined : `${nb.id}-idx`}>
                    <Cover code={nb.code} colour={nb.cover} size={56} />
                    <span className="bub-tile__title">{t(nb.title)}</span>
                    <span className="bub-tile__meta">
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
                  </Tile>
                </li>
              );
            })}
            <li>
              <Tile add onClick={() => setAdding(true)}>
                <Icon name="upload" size={22} />
                <span className="bub-tile__title">{t(P.add)}</span>
                <span className="bub-tile__meta">{t(P.addSub)}</span>
              </Tile>
            </li>
          </Grid>
        )}
        <p className="bub-foot">{t(P.askAdd)}</p>
      </Card>
    </div>
  );
}
