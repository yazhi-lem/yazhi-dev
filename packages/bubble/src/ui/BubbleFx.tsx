"use client";
/** One document-level surface for the Bubble UI's small physical effects.

    A pointer press gets a soft ripple from the point it happened, and a
    button lifts back on release — the drawing moves, never the hit area.
    The effect is skipped when the person prefers reduced motion, when the
    press is not the primary button, and on text fields where a ripple would
    only distract from typing. */
import { useEffect } from "react";

const TARGETS =
  'button, a[href], [role="button"], [role="radio"], [role="switch"], [role="option"], [role="tab"], .bub-tile, .bub-chip';

export function BubbleFx() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(TARGETS);
      if (!target || target.matches("input, textarea, select, [contenteditable='true']")) return;
      if (target.getAttribute("aria-disabled") === "true" || (target as HTMLButtonElement).disabled) return;

      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const size = Math.max(rect.width, rect.height) * 1.7;
      const ripple = document.createElement("span");
      ripple.className = "bub-ripple";
      ripple.setAttribute("aria-hidden", "true");
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;

      if (getComputedStyle(target).position === "static") target.classList.add("bub-fx-static");
      target.classList.add("bub-fx");
      target.appendChild(ripple);
      window.setTimeout(() => {
        ripple.remove();
        if (!target.querySelector(".bub-ripple")) {
          target.classList.remove("bub-fx");
          target.classList.remove("bub-fx-static");
        }
      }, 650);
    };

    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return null;
}
