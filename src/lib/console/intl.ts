"use client";
/** The console's locale-aware formatting, and the one place Tamil content is
    marked.

    The site's default locale is Tamil, but ten module-level `Intl` formatters
    used to be built with `undefined` as their locale — so every number and date
    in the console followed the *browser*, not the visitor's choice. This hook
    builds the formatters per locale instead, once each, and caches them.

    `ta-IN` keeps Latin digits with Indian grouping (`12,34,567`), which is the
    design system's `₹12,450.00` rule; it does not switch to traditional Tamil
    numerals. Month names come from CLDR, so they are localized data, not copy
    we invented.

    `tamilProps` marks Tamil content, and marking is what makes the typography
    work: the console's `[lang="ta"]` rule supplies `--console-font-tamil`
    (Baloo Thambi 2 through `--font-body`), the 1.75 leading and
    `letter-spacing: normal`. An unmarked Tamil string falls through to
    `--console-font-sans` (Plus Jakarta Sans, no Tamil glyphs) and the browser
    substitutes a system face. */

import { useMemo } from "react";
import { useLocale, type Locale } from "@/lib/i18n";

/** BCP-47 tags. `en-IN` groups in lakhs for large values, as the site intends. */
const TAG: Record<Locale, string> = { ta: "ta-IN", en: "en-IN", hi: "hi-IN" };

export interface ConsoleIntl {
  /** The BCP-47 tag in use — handy for tests and debugging, never rendered. */
  tag: string;
  count: (value: number) => string;
  decimal: (value: number) => string;
  percent: (value: number) => string;
  when: (iso: string) => string;
}

const cache = new Map<Locale, ConsoleIntl>();

function build(locale: Locale): ConsoleIntl {
  const tag = TAG[locale] ?? TAG.en;
  const count = new Intl.NumberFormat(tag);
  const decimal = new Intl.NumberFormat(tag, { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: 0 });
  const date = new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeStyle: "short" });
  const built: ConsoleIntl = {
    tag,
    count: (value) => count.format(value),
    decimal: (value) => decimal.format(value),
    percent: (value) => percent.format(value),
    when: (iso) => {
      const at = new Date(iso);
      return Number.isNaN(at.getTime()) ? "" : date.format(at);
    },
  };
  cache.set(locale, built);
  return built;
}

export function useConsoleIntl(): ConsoleIntl {
  const { locale } = useLocale();
  return useMemo(() => cache.get(locale) ?? build(locale), [locale]);
}

/** `lang="ta"` for Tamil content, nothing for anything else. */
export function tamilProps(language: string): { lang?: "ta" } {
  return language === "ta" ? { lang: "ta" } : {};
}
