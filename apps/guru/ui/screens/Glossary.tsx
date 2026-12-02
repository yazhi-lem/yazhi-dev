"use client";
/** Glossary: every term in the notebook, with what it means and the page it
    came from. Search filters as you type; the page chip opens the page. */
import { useId, useState } from "react";
import { CITES, GLOSSARY } from "../../samples";
import { chapterForCite } from "../data";
import { useGuru } from "../GuruApp";
import { Btn, Card, Chip, Sec, WORDS, many } from "../kit";
import { Icon } from "@yazhi/workspace";

const P = {
  search: { ta: "சொல்லைத் தேடு", en: "Search a term" },
  title: { ta: "சொற்களஞ்சியம்", en: "Glossary" },
  sub: { ta: "உங்கள் நூல்களில் வரும் சொற்கள், அவற்றின் பக்கத்துடன்.", en: "The terms your books use, each with its page." },
  count: { ta: "சொற்கள்", en: "terms" },
  empty: { ta: "இந்தச் சொல் இல்லை. வேறு ஒரு சொல்லைத் தேடுங்கள்.", en: "No term matches. Try another spelling." },
  page: { ta: "பக்கம்", en: "page" },
  open: { ta: "பக்கத்தைத் திற", en: "Open the page" },
  from: { ta: "இந்தப் பக்கத்திலிருந்து", en: "From this page" },
};

export function Glossary() {
  const { t, go } = useGuru();
  const [query, setQuery] = useState("");
  const searchId = useId();
  const q = query.trim().toLowerCase();
  const terms = GLOSSARY.filter((entry) => !q || t(entry.term).toLowerCase().includes(q) || t(entry.def).toLowerCase().includes(q));

  return (
    <div className="g-stack">
      <Card>
        <div className="g-field">
          <label className="g-label" htmlFor={searchId}>
            {t(P.search)}
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Icon name="ask" size={18} />
            <input
              id={searchId}
              className="g-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(P.search)}
            />
          </div>
        </div>
      </Card>

      <Card labelledBy="glossary-title">
        <Sec id="glossary-title" icon="list" kicker={t(P.title)} title={t(P.sub)} sub={many(terms.length, t, WORDS.terms)} />
        {terms.length === 0 ? (
          <p className="g-empty">{t(P.empty)}</p>
        ) : (
          <ul className="g-list">
            {terms.map((entry) => {
              const cite = CITES[entry.cite];
              const found = chapterForCite(entry.cite);
              return (
                <li key={entry.term.en} className="g-row">
                  <div className="g-row__text">
                    <p className="g-row__title">{t(entry.term)}</p>
                    <p className="g-row__meta">{t(entry.def)}</p>
                  </div>
                  <Chip>
                    {t(P.page)} {cite.page}
                  </Chip>
                  <Btn
                    size="sm"
                    disabled={!found}
                    onClick={() => {
                      if (!found) return;
                      go("books", { book: found.chapter.notebook, chapter: found.chapter.id, page: String(found.page) });
                    }}
                  >
                    {t(P.open)}
                  </Btn>
                </li>
              );
            })}
          </ul>
        )}
        <p className="g-foot">{t(P.from)} — {t({ ta: "ஆசிரியர் ஒப்புதல் பெற்ற பக்கங்கள்.", en: "teacher-approved pages only." })}</p>
      </Card>
    </div>
  );
}
