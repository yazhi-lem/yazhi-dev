"use client";
/** Language, as a pair of pills — the console's choice of locale, not of
    translation.

    Switching calls `setLocale()`, which already persists the choice twice
    (`localStorage("yazhi-locale")` and the `yazhi-locale` cookie the server
    layout reads), rewrites `<html lang>`, and moves every number, percentage and
    date onto the locale's own formatting via `useConsoleIntl`.

    What it does **not** do yet: change the console's wording. Console copy is
    English `COPY` maps until reviewed Tamil strings land, so a Tamil visitor gets
    Tamil numerals, dates and `lang` — but English words. Stated here and in the
    PR rather than implied by a toggle that looks like a translator.

    The Tamil name comes from `LOCALE_META[].nativeName`, so no Tamil literal
    lives in this component; it carries `lang="ta"` so the console's Tamil leading
    applies, and it is never letter-spaced. */

import { LOCALE_META } from "@yazhi/i18n";
import { FOCUS } from "@/components/console/console-ui";
import { useLocale } from "@/lib/i18n";
import { tamilProps } from "@/lib/console/intl";

/** The two locales the console has copy strategy for; `hi` waits for review. */
const CONSOLE_LOCALES = ["ta", "en"] as const;

export function ConsoleLocaleToggle() {
  const { locale, setLocale } = useLocale();

  return (
    <div role="group" aria-label="Language" className="flex items-center gap-console-xs rounded-console-full bg-console-subtle p-console-xs">
      {CONSOLE_LOCALES.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={locale === value}
          onClick={() => setLocale(value)}
          {...tamilProps(value)}
          className={`min-h-console-tap rounded-console-full px-console-sm text-console-label-md font-semibold ${FOCUS} ${
            locale === value ? "bg-console-card text-console-on-surface" : "text-console-on-subtle hover:text-console-on-surface"
          }`}
        >
          {value === "ta" ? LOCALE_META.ta.nativeName : "EN"}
        </button>
      ))}
    </div>
  );
}
