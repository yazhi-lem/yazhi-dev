import type { ReactNode } from "react";
import type { ConsoleNavIcon } from "@/lib/console/nav";

/** The console's icons, inlined from
    `packages/bubble/design-system/assets/Icons` (24 × 24, 1.75 stroke, round
    caps and joins). Inlined rather than imported as files so they take
    `currentColor` and follow the surface they sit on, as the icon set's
    README asks; the console adds no icon library. Only the glyphs the shell
    needs are here, and an icon never stands alone — every use sits beside its
    label. */

const GLYPHS: Record<ConsoleNavIcon, ReactNode> = {
  layers: <><path d="M12 3.5l9 4.5-9 4.5L3 8z" /><path d="M3 12.25l9 4.5 9-4.5" /><path d="M3 16.25l9 4.5 9-4.5" /></>,
  book: <><path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" /><path d="M12 6.5V20" /></>,
  practice: <><rect x="4.5" y="4" width="15" height="17" rx="3" /><path d="M9 4V2.75h6V4" /><path d="M8.5 12.5l2.3 2.3 4.7-4.8" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10.5" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><path d="M12 14.5v2.5" /></>,
  look: <><path d="M3 19.5l6-9 4 5.5 2.5-3.5 5.5 7z" /><circle cx="16.5" cy="6.5" r="2.5" /></>,
  parcel: <><path d="M12 3l8.5 4.5v9L12 21l-8.5-4.5v-9z" /><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9" /><path d="M7.8 5.3l8.4 4.5" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>,
  document: <><path d="M13.5 3H7a2.5 2.5 0 0 0-2.5 2.5v13A2.5 2.5 0 0 0 7 21h4" /><path d="M13.5 3l5 5v2.5" /><path d="M13.5 3v5h5" /><circle cx="16" cy="16" r="3.2" /><path d="M18.4 18.4L21 21" /></>,
  settings: <><path d="M4 7h8.5M17.5 7H20M4 17h2.5M11.5 17H20" /><circle cx="15" cy="7" r="2.5" /><circle cx="9" cy="17" r="2.5" /></>,
  glossary: <><rect x="3.5" y="6" width="12" height="14" rx="2.5" /><path d="M8 3h10a2.5 2.5 0 0 1 2.5 2.5V16" /><path d="M7 11h5M7 15h3" /></>,
  draft: <><path d="M4 20l4.5-1L19 8.5a2.1 2.1 0 0 0-3-3L5.5 16z" /><path d="M14 7.5l3 3" /><path d="M13 20h7" /></>,
  back: <><path d="M19.5 12h-14" /><path d="M11 6l-6 6 6 6" /></>,
  deeper: <><path d="M4 19.5h5v-5h5v-5h6" /><path d="M17 6.5l3 3-3 3" /></>,
  server: <><rect x="4" y="4" width="16" height="7" rx="2" /><rect x="4" y="13" width="16" height="7" rx="2" /><circle cx="8" cy="7.5" r="0.7" fill="currentColor" /><circle cx="8" cy="16.5" r="0.7" fill="currentColor" /><path d="M12 7.5h4.5M12 16.5h4.5" /></>,
};

export function ConsoleIcon({ name, size = 18, className = "" }: { name: ConsoleNavIcon; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {GLYPHS[name]}
    </svg>
  );
}
