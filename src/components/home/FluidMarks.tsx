"use client";
/** The three Yazhi marks as solid ivory dots.
    Geometry comes from MARK_BUBBLES so the trio keeps the brand's
    three-bubble arrangement; they bob slowly and stay in place. */
import type { CSSProperties } from "react";
import { MARK_BUBBLES } from "@/components/ui/YazhiMark";

export function FluidMarks({
  speaker = null,
  labels,
  markLabel,
  variant = "talk",
  interactive = true,
}: {
  speaker?: number | null;
  labels: readonly string[];
  markLabel?: string;
  variant?: "intro" | "talk";
  interactive?: boolean;
}) {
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
        const className = [
          "fluid-mark",
          `fluid-mark--${i}`,
          speaker === i ? "is-speaking" : "",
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
          <span key={b.r} className={className} style={style} aria-label={labels[i] ?? `யாழ் ${i + 1}`}>
            <span className="fluid-mark__blob" aria-hidden="true" />
          </span>
        );
      })}
    </div>
  );
}
