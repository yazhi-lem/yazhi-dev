"use client";
/** The active locale and copy lookup for every client component under `/app`.

    One hook, so the whole host reads the locale the same way: the site's
    `<LangProvider>` (src/lib/i18n.tsx) owns it — a cookie resolved by the
    root layout, restored after hydration. `useLocale()` deliberately
    THROWS outside a provider; `/app` is always under the root layout, but
    the canvas is also embedded in other pages, so the read is guarded and
    degrades to Tamil rather than taking a whole screen down. The guard is
    `useOptionalLocale()` — a hook that reads context unconditionally and
    returns `null` — never a `try/catch` around `useLocale()`, which would
    make the hook call conditional and break hook order between renders.

    `useAppText()` returns the lookup: `t("app.title")`. See `./copy.ts` for
    where the strings live and the TODO to move them into `@yazhi/i18n`
    (`app.*` namespace, absorbed by i18n-core in a follow-up). */

import { useOptionalLocale } from "@/lib/i18n";
import { DEFAULT_LOCALE, type Locale } from "@yazhi/i18n";
import { appText, type AppKey } from "./copy";

export function useAppLocale(): Locale {
  // `null` means "outside <LangProvider>" (an embedded render, a test):
  // fall back to Tamil, the default locale, instead of throwing.
  return useOptionalLocale() ?? DEFAULT_LOCALE;
}

export function useAppText(): (key: AppKey, params?: Record<string, string | number>) => string {
  const locale = useAppLocale();
  return (key, params) => appText(locale, key, params);
}
