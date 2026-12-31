"use client";
/** The three Yazhi marks as fluid bubbles.
    Geometry comes from MARK_BUBBLES so the trio keeps the brand's
    three-bubble arrangement; the CSS turns each circle into a morphing
    blob that bobs slowly. Tapping a mark pops it like a soap bubble and
    reforms a fresh one in place, while the caller plays that bubble's yazh. */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { MARK_BUBBLES } from "@/components/ui/YazhiMark";

type PopState = { index: number; phase: "pop" | "reborn" } | null;

export function FluidMarks({
  speaker = null,
  labels,
  markLabel,
  variant = "talk",
  onBubble,
  interactive = true,
}: {
  speaker?: number | null;
  labels: readonly string[];
  markLabel?: string;
  variant?: "intro" | "talk";
  onBubble?: (index: number) => void;
  interactive?: boolean;
}) {
  const [pop, setPop] = useState<PopState>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer);
    },
    [],
  );

  const popBubble = (i: number) => {
    onBubble?.(i);
    for (const timer of timers.current) clearTimeout(timer);
    timers.current = [];
    setPop({ index: i, phase: "pop" });
    timers.current.push(
      setTimeout(() => {
        setPop({ index: i, phase: "reborn" });
        timers.current.push(
          setTimeout(() => setPop(null), 700),
        );
      }, 430),
    );
  };

  return (
    <div
      className={`fluid-marks fluid-marks--${variant}`}
      role="group"
      aria-label={markLabel}
    >
      {MARK_BUBBLES.map((b, i) => {
        const style: CSSProperties = {
          left: `${(b.cx - b.r).toFixed(2)}%`,
          top: `${(b.cy - b.r).toFixed(2)}%`,
          width: `${(b.r * 2).toFixed(2)}%`,
          height: `${(b.r * 2).toFixed(2)}%`,
        };
        const phase = pop?.index === i ? pop.phase : null;
        const className = [
          "fluid-mark",
          `fluid-mark--${i}`,
          speaker === i ? "is-speaking" : "",
          phase === "pop" ? "is-popping" : "",
          phase === "reborn" ? "is-reborn" : "",
        ]
          .filter(Boolean)
          .join(" ");
        if (!interactive) {
          return (
            <span key={b.r} className={className} style={style} aria-hidden="true">
              <span className="fluid-mark__blob" aria-hidden="true" />
            </span>
          );
        }
        return (
          <button
            key={b.r}
            type="button"
            className={className}
            style={style}
            aria-label={labels[i] ?? `யாழ் ${i + 1}`}
            onClick={() => popBubble(i)}
          >
            <span className="fluid-mark__ring" aria-hidden="true" />
            <span className="fluid-mark__blob" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
