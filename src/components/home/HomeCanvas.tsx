"use client";
import { useRef, useState, type KeyboardEvent } from "react";
import { MARK_BUBBLES } from "@/components/ui/LogoMark";
import { kurinjiHum, periYazh, vilYazh, wake } from "@/components/sound/yazhVoice";
import { bubbleT } from "@yazhi/bubble/locales";
import { IDENTITY } from "@/lib/content";
import { useLocale } from "@/lib/i18n";

/** Each bubble of the mark is a yazh: small to large, the bees' Kurinji,
    the bow yazh, the great yazh (see yazhVoice). */
const VOICES = [
  { key: "kurinji", play: kurinjiHum, ms: 2400 },
  { key: "vilyazh", play: vilYazh, ms: 1400 },
  { key: "periyazh", play: periYazh, ms: 1600 },
] as const;

/** Hit area beyond each bubble, in viewBox units: enough for a 44 px
    target at the smallest canvas size, without reaching the next bubble
    (the brand's equal gap is about 6). */
const REACH = 3;

/** The home screen: a blank ink canvas with the Yazhi mark floating in the
    middle, and nothing else. Each of its three bubbles sounds one of the
    Sangam bards' yazh when a person taps it or presses Enter or Space on
    it; nothing sounds by itself. Styles live in globals.css ("the home
    canvas"). */
export function HomeCanvas() {
  const { locale } = useLocale();
  const t = (key: string) => bubbleT(`bubble.sound.${key}`, locale);
  const [ringing, setRinging] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sound = async (i: number) => {
    // the AudioContext must be made inside this press, or the browser blocks it
    if (!(await wake())) return;
    VOICES[i].play();
    setRinging(i);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setRinging(null), VOICES[i].ms);
  };

  const onKey = (i: number) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      void sound(i);
    }
  };

  return (
    <main className="home-canvas">
      <h1 className="sr-only">
        <span lang="ta">{IDENTITY.nameTa}</span> <span lang="en">{IDENTITY.nameEn}</span>
      </h1>
      <svg viewBox="0 0 100 100" className="home-mark" role="group" aria-label={t("marks")}>
        {MARK_BUBBLES.map((b, i) => (
          <g
            key={b.r}
            role="button"
            tabIndex={0}
            aria-label={t(VOICES[i].key)}
            className={`home-bubble${ringing === i ? " is-ringing" : ""}`}
            onClick={() => void sound(i)}
            onKeyDown={onKey(i)}
          >
            <circle cx={b.cx} cy={b.cy} r={b.r + REACH} className="home-bubble-reach" />
            <circle cx={b.cx} cy={b.cy} r={b.r} className="home-bubble-fill" />
          </g>
        ))}
      </svg>
    </main>
  );
}
