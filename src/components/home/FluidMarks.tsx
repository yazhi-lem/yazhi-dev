"use client";
/** The three Yazhi marks as solid ivory fluid bubbles.
    Geometry comes from MARK_BUBBLES so the trio keeps the brand's
    three-bubble arrangement; the CSS turns each circle into a morphing
    blob that bobs slowly. Drag a mark with the cursor (or a finger) to
    move it around inside the mark area. */
import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { MARK_BUBBLES } from "@/components/ui/YazhiMark";

type Offset = { x: number; y: number };
type DragState = {
  index: number;
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  minDx: number;
  maxDx: number;
  minDy: number;
  maxDy: number;
  moved: boolean;
};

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
  const [offsets, setOffsets] = useState<Record<number, Offset>>({});
  const [dragging, setDragging] = useState<number | null>(null);
  const drag = useRef<DragState | null>(null);

  const onPointerDown = (i: number, e: ReactPointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    const container = el.parentElement;
    if (!container) return;
    const rect = el.getBoundingClientRect();
    const box = container.getBoundingClientRect();
    const current = offsets[i] ?? { x: 0, y: 0 };
    drag.current = {
      index: i,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: current.x,
      originY: current.y,
      // keep the whole mark inside the mark area while dragging
      minDx: current.x + (box.left - rect.left),
      maxDx: current.x + (box.right - rect.right),
      minDy: current.y + (box.top - rect.top),
      maxDy: current.y + (box.bottom - rect.bottom),
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
    setDragging(i);
  };

  const onPointerMove = (i: number, e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.index !== i || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved) {
      // a plain click/tap must never nudge the mark; wait for a real drag
      if (Math.hypot(dx, dy) < 6) return;
      d.moved = true;
    }
    const rawX = d.originX + dx;
    const rawY = d.originY + dy;
    const x = Math.min(d.maxDx, Math.max(d.minDx, rawX));
    const y = Math.min(d.maxDy, Math.max(d.minDy, rawY));
    setOffsets((prev) => ({ ...prev, [i]: { x, y } }));
  };

  const endDrag = (i: number, e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.index !== i || d.pointerId !== e.pointerId) return;
    drag.current = null;
    setDragging(null);
    if (!d.moved) {
      // snap back any sub-threshold jitter so clicks leave the mark in place
      setOffsets((prev) => ({ ...prev, [i]: { x: d.originX, y: d.originY } }));
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // capture already gone
    }
  };

  return (
    <div
      className={`fluid-marks fluid-marks--${variant}`}
      role="group"
      aria-label={markLabel}
    >
      {MARK_BUBBLES.map((b, i) => {
        const off = offsets[i] ?? { x: 0, y: 0 };
        const style = {
          left: `${(b.cx - b.r).toFixed(2)}%`,
          top: `${(b.cy - b.r).toFixed(2)}%`,
          width: `${(b.r * 2).toFixed(2)}%`,
          height: `${(b.r * 2).toFixed(2)}%`,
          "--mark-x": `${off.x}px`,
          "--mark-y": `${off.y}px`,
        } as CSSProperties;
        const className = [
          "fluid-mark",
          `fluid-mark--${i}`,
          speaker === i ? "is-speaking" : "",
          dragging === i ? "is-dragging" : "",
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
            onPointerDown={(e) => onPointerDown(i, e)}
            onPointerMove={(e) => onPointerMove(i, e)}
            onPointerUp={(e) => endDrag(i, e)}
            onPointerCancel={(e) => endDrag(i, e)}
            onLostPointerCapture={(e) => endDrag(i, e)}
          >
            <span className="fluid-mark__blob" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
