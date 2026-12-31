"use client";
import { useEffect, useRef, useState } from "react";
import { parseColor, runShow } from "./fireworks";

/** Shown from the page's first open until this moment, then never again:
    the first fortnight of 2027, through Pongal (14 Jan), India time. */
const SHOW_UNTIL = Date.parse("2027-01-15T00:00:00+05:30");
/** Each visit gets the show once, not on every return to the page. */
const SEEN_KEY = "yazhi-new-year-2027";
/** the palette's five hues, one per launch place, left to right */
const HUES = ["--kurinji", "--mullai", "--marutham", "--neytal", "--palai"];

/** New Year 2027 on the home canvas: about ten seconds of fireworks, five
    kinds of shell in the palette's five hues, then a finale, then the page
    falls quiet. Silent (browsers block sound until a tap). Decorative
    only, so hidden from assistive tech; off for reduced motion, after the
    date above, and after the first showing in a visit. Never blocks a tap
    on the mark. The show itself is fireworks.ts. */
export function NewYearBursts() {
  const [phase, setPhase] = useState<"off" | "on" | "ending">("off");
  const sky = useRef<HTMLCanvasElement>(null);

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
    if (phase !== "on" || !sky.current) return;
    const css = getComputedStyle(document.documentElement);
    const token = (name: string) => parseColor(css.getPropertyValue(name));
    let end: ReturnType<typeof setTimeout> | undefined;
    const stop = runShow({
      sky: sky.current,
      hues: HUES.map(token),
      gold: token("--gold"),
      ivory: token("--ivory"),
      onDone: () => {
        setPhase("ending");
        end = setTimeout(() => setPhase("off"), 1500);
      },
    });
    return () => {
      stop();
      if (end) clearTimeout(end);
    };
  }, [phase]);

  if (phase === "off") return null;
  return (
    <div className={`ny-show${phase === "ending" ? " is-ending" : ""}`} aria-hidden="true">
      <canvas ref={sky} className="ny-layer" />
    </div>
  );
}
