"use client";
/** The console's palette switch — Light / Dark, words not icons.

    The server renders `data-theme` from the `yazhi-theme` cookie, so the first
    paint is already the chosen palette: no flash, and no hydration mismatch from
    a client-only read. Choosing writes the cookie (the server's truth on the next
    request) **and** `localStorage("yazhi-theme")`, then flips the attribute in
    place so the current view changes immediately without a round trip.

    The console palette is independent of the site's `data-mode`: the site's
    light/dark follows the OS, the console follows this choice, defaulting to
    light per the specification. */

import { useState } from "react";
import { FOCUS } from "@/components/console/console-ui";
import { persistTheme, type ConsoleTheme } from "@/lib/console/theme";

export type { ConsoleTheme };
const MODES = ["light", "dark"] as const;

export function ConsoleThemeToggle({ initial }: { initial: ConsoleTheme }) {
  const [theme, setTheme] = useState<ConsoleTheme>(initial);

  function choose(next: ConsoleTheme) {
    setTheme(next);
    persistTheme(next);
  }

  return (
    <div role="group" aria-label="Theme" className="flex items-center gap-console-xs rounded-console-full bg-console-subtle p-console-xs">
      {MODES.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          onClick={() => choose(value)}
          className={`min-h-console-tap rounded-console-full px-console-sm text-console-label-md font-semibold ${FOCUS} ${
            theme === value ? "bg-console-card text-console-on-surface" : "text-console-on-subtle hover:text-console-on-surface"
          }`}
        >
          {value === "light" ? "Light" : "Dark"}
        </button>
      ))}
    </div>
  );
}
