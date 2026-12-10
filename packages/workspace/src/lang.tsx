"use client";
import { useCallback, useEffect } from "react";
import { Segmented } from "@yazhi/bubble/ui";
import { useStored } from "./store";
import type { Bi, WsLang } from "./types";

/** One language choice for every workspace. Tamil is the default; a
    workspace that doesn't speak the chosen language falls back to Tamil. */
export const LANG_KEY = "yazhi-ws-lang";

/** Each language's own name, written in the language currently on screen —
    one language at a time, never two side by side. */
export const LANG_NAMES: Record<WsLang, { label: string; name: Record<WsLang, string> }> = {
  ta: { label: "த", name: { ta: "தமிழ்", en: "Tamil", te: "తమిళం" } },
  en: { label: "EN", name: { ta: "ஆங்கிலம்", en: "English", te: "ఆంగ్లం" } },
  te: { label: "తె", name: { ta: "தெலுங்கு", en: "Telugu", te: "తెలుగు" } },
};

export function pick(b: Bi | string, lang: WsLang): string {
  if (typeof b === "string") return b;
  if (lang === "te") return b.te ?? b.en;
  return b[lang];
}

export function useWsLang(available: WsLang[]) {
  const [chosen, setLang] = useStored<WsLang>(LANG_KEY, "ta");
  const lang: WsLang = available.includes(chosen) ? chosen : "ta";
  const t = useCallback((b: Bi | string) => pick(b, lang), [lang]);
  // The screen and its <html lang> move together, so Tamil line-height and
  // the right font apply to the whole page, not just the workspace root. The
  // timeout lets the host locale provider settle first; the workspace's
  // chosen language is the one on screen, so it wins for the page.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const apply = () => {
      document.documentElement.lang = lang;
    };
    apply();
    const id = window.setTimeout(apply, 0);
    return () => window.clearTimeout(id);
  }, [lang]);
  return { lang, setLang, t };
}

/** த | EN (| తె) — switches every label in the workspace. */
export function LangToggle({
  available,
  lang,
  onChange,
  full = false,
  label = "Language",
}: {
  available: WsLang[];
  lang: WsLang;
  onChange: (l: WsLang) => void;
  /** show the language's own name (தமிழ் · English), not the short chip */
  full?: boolean;
  label?: string;
}) {
  return (
    <Segmented
      label={label}
      value={lang}
      onChange={onChange}
      options={available.map((l) => ({ value: l, label: full ? LANG_NAMES[l].name[lang] : LANG_NAMES[l].label, lang: l }))}
    />
  );
}
