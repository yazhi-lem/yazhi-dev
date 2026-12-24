"use client";
/** Group IV score check: right answers in, marks out, by the Commission's own
    scheme. It shows the rule that catches people out — below 60 in Tamil, the
    rest of the paper is not evaluated. The arithmetic is ../../exam-scheme.

    DRAFT: the Tamil on this screen has no native-speaker sign-off yet. */
import { useId, useState } from "react";
import type { Bi } from "@yazhi/workspace/types";
import { GROUP_IV, standing, type RightAnswers } from "../../exam-scheme";
import { useGuru } from "../GuruApp";
import { Card, Field, Input, Meter, Notice, Sec, Stat } from "../kit";

const PARTS: { key: keyof RightAnswers; label: Bi }[] = [
  { key: "a", label: { ta: "பகுதி அ · தமிழ்", en: "Part A · Tamil" } },
  { key: "b", label: { ta: "பகுதி ஆ · பொது அறிவு", en: "Part B · General Studies" } },
  { key: "c", label: { ta: "பகுதி இ · திறனறிவு", en: "Part C · Aptitude" } },
];

export function ScoreCheck() {
  const { t } = useGuru();
  const base = useId();
  const [text, setText] = useState<Record<keyof RightAnswers, string>>({ a: "", b: "", c: "" });
  const started = Object.values(text).some((v) => v !== "");
  const s = standing({ a: Number(text.a), b: Number(text.b), c: Number(text.c) });

  const title = !s.counted
    ? t({ ta: "முதலில் தமிழில் 60 மதிப்பெண்", en: "First, 60 marks in Tamil" })
    : s.qualifies
      ? t({ ta: "குறைந்தபட்ச மதிப்பெண்ணை எட்டிவிட்டீர்கள்", en: "You are past the minimum" })
      : t({ ta: "குறைந்தபட்சத்துக்கு இன்னும் கொஞ்சம்", en: "A little short of the minimum" });
  const body = !s.counted
    ? t({
        ta: `தமிழில் இன்னும் ${s.moreInPartA} சரியான விடை தேவை. அதுவரை மற்ற இரு பகுதிகளும் திருத்தப்படாது.`,
        en: `${s.moreInPartA} more right in Tamil. Until then the other two parts are not evaluated.`,
      })
    : s.qualifies
      ? t({
          ta: "இது தேர்வுக்கான உறுதி அல்ல: தரவரிசையும் காலியிடங்களும் முடிவு செய்யும்.",
          en: "This does not mean selection: rank and vacancies decide that.",
        })
      : t({ ta: `இன்னும் ${s.moreOverall} சரியான விடை தேவை.`, en: `${s.moreOverall} more right answers needed.` });

  return (
    <Card labelledBy="score-title">
      <Sec
        id="score-title"
        icon="scale"
        kicker={t({ ta: "குரூப் IV · மாதிரித் தேர்வுக்குப் பின்", en: "Group IV · after a mock test" })}
        title={t({ ta: "எத்தனை சரி? மதிப்பெண்ணைப் பாருங்கள்", en: "How many right? See your marks" })}
        sub={t({ ta: "ஒவ்வொரு பகுதியிலும் சரியான விடைகளின் எண்ணிக்கையை இடுங்கள்.", en: "Enter how many you got right in each part." })}
      />
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(11rem, 1fr))" }}>
        {PARTS.map((p) => (
          <Field key={p.key} label={`${t(p.label)} / ${GROUP_IV.parts[p.key]}`} htmlFor={`${base}-${p.key}`}>
            <Input
              id={`${base}-${p.key}`}
              type="number"
              inputMode="numeric"
              min={0}
              max={GROUP_IV.parts[p.key]}
              value={text[p.key]}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "");
                setText((all) => ({ ...all, [p.key]: v === "" ? "" : String(Math.min(GROUP_IV.parts[p.key], Number(v))) }));
              }}
            />
          </Field>
        ))}
      </div>
      {started && (
        <div className="g-stack" style={{ gap: "1rem" }} aria-live="polite">
          <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", flexWrap: "wrap" }}>
            <Stat value={s.total} sub="/ 300" label={`${s.total} / 300`} />
            <div style={{ flex: "1 1 14rem", minWidth: 0 }}>
              {PARTS.map((p) => (
                <p key={p.key} className="bub-row__meta" style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
                  <span>{t(p.label)}</span>
                  <span>{p.key === "a" || s.counted ? s.marks[p.key] : t({ ta: "திருத்தப்படாது", en: "not evaluated" })}</span>
                </p>
              ))}
              <span style={{ display: "block", marginTop: "0.5rem" }}>
                <Meter value={Math.min(1, s.marks.a / GROUP_IV.partAMinimum)} wait={!s.counted} label={t({ ta: "தமிழ் — 60 மதிப்பெண்ணை நோக்கி", en: "Tamil — towards 60 marks" })} />
              </span>
            </div>
          </div>
          <Notice tone={s.qualifies ? "go" : undefined} icon={s.qualifies ? "practice" : "flag"} title={title}>
            {body}
          </Notice>
        </div>
      )}
      <p className="bub-foot">
        {t({
          ta: `TNPSC அறிவிக்கை ${GROUP_IV.notification}, பிரிவு 6: ஒரு கேள்விக்கு 1.5 மதிப்பெண்; தமிழில் குறைந்தது 60, மொத்தம் குறைந்தது 90. உங்கள் தேர்வின் அறிவிக்கையையும் பாருங்கள்.`,
          en: `TNPSC Notification ${GROUP_IV.notification}, section 6: 1.5 marks a question; at least 60 in Tamil and 90 overall. Check the notification for your own exam too.`,
        })}
      </p>
    </Card>
  );
}
