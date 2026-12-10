"use client";
/** The mobile navigation: the drawer trigger and the sheet it opens.

    This component owns the whole drawer — open state, initial focus, the Tab
    trap, Escape and the body scroll lock — because `ConsoleShell` must stay a
    server component. The sheet renders the same `ConsoleNavBody` as the
    desktop rail, so the two cannot drift apart.

    Both controls carry a word: the icon set has no menu or close glyph, and a
    bare glyph would be an unlabelled control. Motion is Tailwind's 150 ms
    `ease-out` with `motion-reduce:transition-none`, so this slice consumes no
    stylesheet. */

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ConsoleNavBody } from "./ConsoleRail";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-primary";
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConsoleMobileNav() {
  // `open` is derived, not stored: the drawer is open only while the path it
  // was opened on is current, so following a link closes it without an effect
  // and without stealing focus from the page that just loaded.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const pathname = usePathname();
  const open = openedAt !== null && openedAt === pathname;
  const trigger = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpenedAt(null);
    trigger.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const { style } = document.body;
    const previous = style.overflow;
    style.overflow = "hidden";
    sheet.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        return close();
      }
      if (event.key !== "Tab" || !sheet.current) return;
      const items = [...sheet.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      style.overflow = previous;
    };
  }, [open, close]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={open ? "console-drawer" : undefined}
        onClick={() => (open ? close() : setOpenedAt(pathname))}
        className={`inline-flex min-h-console-tap items-center rounded-console px-console-sm text-console-body-sm font-semibold text-console-on-surface-variant hover:bg-console-surface lg:hidden ${FOCUS}`}
      >
        Menu
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div aria-hidden="true" onClick={close} className="absolute inset-0 bg-console-on-surface/40" />
          <div
            id="console-drawer"
            ref={sheet}
            role="dialog"
            aria-modal="true"
            aria-label="Console navigation"
            className="absolute inset-y-0 left-0 flex w-console-rail max-w-full flex-col border-r border-console-outline-variant bg-console-card transition-transform duration-150 ease-out motion-reduce:transition-none"
          >
            <div className="flex min-h-console-header items-center justify-between gap-console-sm border-b border-console-outline-variant px-console-md">
              <span className="text-console-title-md font-semibold text-console-on-surface">Navigation</span>
              <button type="button" onClick={close} className={`min-h-console-tap rounded-console px-console-sm text-console-body-sm font-semibold text-console-on-surface-variant hover:bg-console-surface ${FOCUS}`}>
                Close
              </button>
            </div>
            <ConsoleNavBody />
          </div>
        </div>
      ) : null}
    </>
  );
}
