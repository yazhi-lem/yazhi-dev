"use client";
/** Settings: the paper you are preparing for, the books you read, the
    language, the look and the reading size. Everything is stored on this
    device; nothing here is a placeholder. */
import { useState } from "react";
import { NOTEBOOKS, tierLabel, type Tier } from "../../samples";
import { chaptersOf, sourceCount } from "../data";
import { useGuru } from "../GuruApp";
import { Btn, Card, Chip, Cover, Sec, Seg, Switch, WORDS, many } from "../kit";
import { Icon } from "@yazhi/workspace";

const P = {
  studying: { ta: "படிப்பு", en: "Studying" },
  tier: { ta: "தேர்வு நிலை", en: "Exam tier" },
  tierHelp: { ta: "சுருக்கமும் பயிற்சி வினாவும் இந்த நிலைக்கு ஏற்ப மாறும்.", en: "The summary and the practice question follow this tier." },
  books: { ta: "என் குருநூல்கள்", en: "My GuruBooks" },
  booksTitle: { ta: "உங்கள் புத்தகங்கள்", en: "Your books" },
  booksHelp: { ta: "ஒவ்வொரு நூலும் ஆசிரியர் ஒப்பிட்ட பக்கங்களிலிருந்தே பதில் சொல்லும்.", en: "Every book answers only from teacher-approved pages." },
  yesClear: { ta: "ஆம், அழி", en: "Yes, clear" },
  cancel: { ta: "வேண்டாம்", en: "Cancel" },
  confirm: { ta: "வரலாறும் முன்னேற்றமும் அழியும். தொடரவா?", en: "History and progress will be erased. Continue?" },
  manage: { ta: "புத்தகங்களைப் பார்", en: "Open GuruBooks" },
  see: { ta: "பார்வை", en: "Seeing and reading" },
  suit: { ta: "உங்களுக்கு ஏற்றபடி", en: "Set it to suit you" },
  size: { ta: "வாசிப்பு எழுத்தின் அளவு", en: "Reading text size" },
  sizeHelp: { ta: "வாசிப்புத் திரையில் மட்டும் — மற்ற திரைகள் மாறாது.", en: "On the reading screen only; other screens stay put." },
  explain: { ta: "தவறுக்கு விளக்கம்", en: "Explain wrong answers" },
  explainHelp: { ta: "தவறான விடைக்கு அருகிலுள்ள பக்கத்திலிருந்து விளக்கம்.", en: "A wrong answer gets an explanation from the nearest page." },
  language: { ta: "மொழி", en: "Language" },
  languageHelp: { ta: "ஒரு மொழி மட்டும் — கேள்வி, பதில், பொத்தான்கள் எல்லாம் அதில்.", en: "One language at a time — questions, answers and buttons." },
  look: { ta: "தோற்றம்", en: "Look" },
  lookHelp: { ta: "பகல் அல்லது இரவு. இரவில் நீண்ட நேரம் படிக்க வசதி.", en: "Day or night. Night is easier for long reading." },
  day: { ta: "பகல்", en: "Day" },
  night: { ta: "இரவு", en: "Night" },
  device: { ta: "இந்தச் சாதனத்தில் மட்டும்", en: "On this device only" },
  deviceBody: { ta: "உங்கள் முன்னேற்றமும் கேள்விகளும் இங்கேயே இருக்கும்; நிறுவனத்துக்கு அனுப்பப்படுவதில்லை.", en: "Your progress and questions stay here; they are not sent to the institute." },
  clear: { ta: "இந்தச் சாதனத்தின் வரலாற்றை அழி", en: "Clear this device's history" },
  cleared: { ta: "அழிக்கப்பட்டது.", en: "Cleared." },
  yes: { ta: "ஆம்", en: "On" },
  no: { ta: "இல்லை", en: "Off" },
};

export function Settings() {
  const { t, lang, setLang, look, setLook, scale, setScale, explain, setExplain, tier, setTier, go, history, progress, clear } = useGuru();
  const [cleared, setCleared] = useState(false);
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="g-stack">
      <Card labelledBy="set-tier">
        <Sec id="set-tier" icon="scale" kicker={t(P.studying)} title={t(P.tier)} sub={t(P.tierHelp)} />
        <Seg
          label={t(P.tier)}
          value={tier}
          onChange={(v) => setTier(v as Tier)}
          options={(["IV", "II", "I"] as Tier[]).map((v) => ({ value: v, label: t(tierLabel[v]) }))}
        />
      </Card>

      <Card labelledBy="set-books">
        <Sec
          id="set-books"
          icon="book"
          kicker={t(P.books)}
          title={t(P.booksTitle)}
          sub={t(P.booksHelp)}
          action={
            <Btn size="sm" onClick={() => go("books")}>
              {t(P.manage)}
            </Btn>
          }
        />
        <ul className="g-list">
          {NOTEBOOKS.map((nb) => (
            <li key={nb.id} className="g-row">
              <Cover code={nb.code} colour={nb.cover} size={32} />
              <div className="g-row__text">
                <p className="g-row__title">{t(nb.title)}</p>
                <p className="g-row__meta">
                  {nb.faculty}
                  {nb.state === "ready"
                    ? ` · ${many(sourceCount(nb.id), t, WORDS.sources)}`
                    : ` · ${t({ ta: "பக்கங்கள் தயாராகின்றன", en: "pages being indexed" })}`}
                </p>
              </div>
              {nb.state === "ready" ? (
                <Chip tone="go" icon="practice">
                  {many(chaptersOf(nb.id).length, t, WORDS.chapters)}
                </Chip>
              ) : (
                <Chip icon="history">{t({ ta: "தயாராகிறது", en: "Indexing" })}</Chip>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card labelledBy="set-see">
        <Sec id="set-see" icon="sliders" kicker={t(P.see)} title={t(P.suit)} />
        <ul className="g-list">
          <li className="g-row">
            <div className="g-row__text">
              <p className="g-row__title">{t(P.language)}</p>
              <p className="g-row__meta">{t(P.languageHelp)}</p>
            </div>
            <Seg
              label={t(P.language)}
              value={lang}
              onChange={(v) => setLang(v)}
              options={[
                { value: "ta", label: "தமிழ்", lang: "ta" },
                { value: "en", label: "English", lang: "en" },
              ]}
            />
          </li>
          <li className="g-row">
            <div className="g-row__text">
              <p className="g-row__title">{t(P.look)}</p>
              <p className="g-row__meta">{t(P.lookHelp)}</p>
            </div>
            <Seg
              label={t(P.look)}
              value={look}
              onChange={(v) => setLook(v as "day" | "night")}
              options={[
                { value: "day", label: t(P.day) },
                { value: "night", label: t(P.night) },
              ]}
            />
          </li>
          <li className="g-row">
            <div className="g-row__text">
              <p className="g-row__title">{t(P.size)}</p>
              <p className="g-row__meta">{t(P.sizeHelp)}</p>
            </div>
            <div className="g-seg" role="group" aria-label={t(P.size)}>
              <button type="button" aria-label={t({ ta: "சிறிய எழுத்து", en: "Smaller text" })} onClick={() => setScale(Math.max(0.9, Math.round((scale - 0.1) * 10) / 10))}>
                A−
              </button>
              <output aria-live="polite" style={{ alignSelf: "center", padding: "0 0.5rem", fontWeight: 700 }}>
                {Math.round(scale * 100)}%
              </output>
              <button type="button" aria-label={t({ ta: "பெரிய எழுத்து", en: "Larger text" })} onClick={() => setScale(Math.min(1.4, Math.round((scale + 0.1) * 10) / 10))}>
                A+
              </button>
            </div>
          </li>
          <li className="g-row">
            <div className="g-row__text">
              <p className="g-row__title">{t(P.explain)}</p>
              <p className="g-row__meta">{t(P.explainHelp)}</p>
            </div>
            <Switch checked={explain} onChange={setExplain} label={t(P.explain)} onWord={t(P.yes)} offWord={t(P.no)} />
          </li>
        </ul>
      </Card>

      <div className="g-notice">
        <Icon name="shield" size={18} />
        <p className="g-notice__title">{t(P.device)}</p>
        <p>{t(P.deviceBody)}</p>
      </div>

      <div className="g-pair">
        {confirming ? (
          <>
            <p className="g-row__meta" style={{ flex: "1 1 16rem" }}>
              {t(P.confirm)}
            </p>
            <Btn size="sm" onClick={() => setConfirming(false)}>
              {t(P.cancel)}
            </Btn>
            <Btn
              size="sm"
              tone="stop"
              className="g-pair__go"
              onClick={() => {
                clear();
                setCleared(true);
                setConfirming(false);
              }}
            >
              {t(P.yesClear)}
            </Btn>
          </>
        ) : (
          <>
            <Btn size="sm" onClick={() => setConfirming(true)}>
              {t(P.clear)}
            </Btn>
            <p className="g-foot" role="status">
              {cleared
                ? t(P.cleared)
                : `${many(history.length, t, { ta: ["நிகழ்வு", "நிகழ்வுகள்"], en: ["entry", "entries"] })} · ${many(Object.keys(progress).length, t, { ta: ["பாடம்", "பாடங்கள்"], en: ["lesson", "lessons"] })}`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
