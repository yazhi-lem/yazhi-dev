"use client";
import { useEffect, useState } from "react";
import { THINAI } from "@/lib/content";
import { useLocale } from "@/lib/i18n";

/** Shown from the page's first open until this moment, then never again:
    the first fortnight of 2027, through Pongal (14 Jan), India time. */
const SHOW_UNTIL = Date.parse("2027-01-15T00:00:00+05:30");
/** Each visit gets the bursts once, not on every return to the page. */
const SEEN_KEY = "yazhi-new-year-2027";
/** Long enough for the last burst to fade; then the overlay unmounts. */
const RUN_MS = 6200;

/** Where each thinai bursts around the mark, in viewport %, in the Sangam
    order of the five landscapes: kurinji first, palai last. */
const PLACES: Record<string, { x: number; y: number }> = {
  kurinji: { x: 50, y: 18 },
  mullai: { x: 20, y: 36 },
  marutham: { x: 80, y: 36 },
  neytal: { x: 28, y: 76 },
  palai: { x: 72, y: 76 },
};
const ORDER = ["kurinji", "mullai", "marutham", "neytal", "palai"] as const;
const SPARKS = 12;

/** New Year 2027 on the home canvas: five silent bursts of bubbles, one
    for each thinai in its own hue, each with its name, before the page
    falls quiet again. Decorative only, so hidden from assistive tech;
    off for reduced motion, after the date above, and after the first
    showing in a visit. Never blocks a tap on the mark. */
export function NewYearBursts() {
  const { locale } = useLocale();
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (Date.now() >= SHOW_UNTIL) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (window.sessionStorage.getItem(SEEN_KEY)) return;
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // private mode: show it, and it may show again on the next visit
    }
    const start = setTimeout(() => setOn(true), 0);
    const end = setTimeout(() => setOn(false), RUN_MS);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, []);

  if (!on) return null;
  return (
    <div className="ny-bursts" aria-hidden="true">
      {ORDER.map((key, i) => {
        const thinai = THINAI.find((t) => t.key === key);
        const place = PLACES[key];
        if (!thinai || !place) return null;
        return (
          <div
            key={key}
            className="ny-burst"
            style={
              {
                left: `${place.x}%`,
                top: `${place.y}%`,
                "--ny-hue": `var(--${key})`,
                "--ny-delay": `${0.3 + i * 0.75}s`,
              } as React.CSSProperties
            }
          >
            {Array.from({ length: SPARKS }, (_, s) => (
              <span
                key={s}
                className="ny-spark"
                style={{ "--ny-angle": `${(360 / SPARKS) * s + i * 9}deg` } as React.CSSProperties}
              />
            ))}
            <span className="ny-name" lang={locale === "en" ? "en" : "ta"}>
              {locale === "en" ? thinai.en : thinai.ta}
            </span>
          </div>
        );
      })}
    </div>
  );
}
