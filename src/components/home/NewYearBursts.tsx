"use client";
import { useEffect, useRef, useState } from "react";
import { THINAI } from "@/lib/content";
import { useLocale } from "@/lib/i18n";
import { parseColor, runShow, type Stage, type ThinaiShowKey } from "./fireworks";

/** Shown from the page's first open until this moment, then never again:
    the first fortnight of 2027, through Pongal (14 Jan), India time. */
const SHOW_UNTIL = Date.parse("2027-01-15T00:00:00+05:30");
/** Each visit gets the show once, not on every return to the page. */
const SEEN_KEY = "yazhi-new-year-2027";
/** the five thinai, left to right, in the Sangam order */
const ORDER: ThinaiShowKey[] = ["kurinji", "mullai", "marutham", "neytal", "palai"];

/** New Year 2027 on the home canvas: fireworks over the five thinai, each
    landscape along the bottom with its own kind of shell in its own hue,
    then a finale, then the page falls quiet. Silent (browsers block sound
    until a tap). Decorative only, so hidden from assistive tech; off for
    reduced motion, after the date above, and after the first showing in a
    visit. Never blocks a tap on the mark. The show itself is fireworks.ts. */
export function NewYearBursts() {
  const { locale } = useLocale();
  const [phase, setPhase] = useState<"off" | "on" | "ending">("off");
  const sky = useRef<HTMLCanvasElement>(null);
  const land = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (Date.now() >= SHOW_UNTIL) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (window.sessionStorage.getItem(SEEN_KEY)) return;
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // private mode: show it, and it may show again on the next visit
    }
    const id = setTimeout(() => setPhase("on"), 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (phase !== "on" || !sky.current || !land.current) return;
    const css = getComputedStyle(document.documentElement);
    const token = (name: string) => parseColor(css.getPropertyValue(name));
    const stages: Stage[] = ORDER.map((key) => {
      const t = THINAI.find((x) => x.key === key);
      return { key, name: (locale === "en" ? t?.en : t?.ta) ?? key, hue: token(`--${key}`) };
    });
    let end: ReturnType<typeof setTimeout> | undefined;
    const stop = runShow({
      sky: sky.current,
      land: land.current,
      stages,
      gold: token("--gold"),
      ivory: token("--ivory"),
      night: token("--night"),
      font: getComputedStyle(document.body).fontFamily || "sans-serif",
      onDone: () => {
        setPhase("ending");
        end = setTimeout(() => setPhase("off"), 1500);
      },
    });
    return () => {
      stop();
      if (end) clearTimeout(end);
    };
    // the show runs once; a locale change mid-show does not restart it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase === "on"]);

  if (phase === "off") return null;
  return (
    <div className={`ny-show${phase === "ending" ? " is-ending" : ""}`} aria-hidden="true">
      <canvas ref={sky} className="ny-layer" />
      <canvas ref={land} className="ny-layer" />
    </div>
  );
}
