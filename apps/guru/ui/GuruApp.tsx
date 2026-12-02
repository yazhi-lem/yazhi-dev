"use client";
/** /guru — the Guru app.

    One shell, one language at a time: the rail carries the app icon, the page
    header names the screen and says what it is for, and the header holds the
    language switch and the look. Every screen below is a small app of its own:
    ask a question from the notebook, open the cited page, practise from a past
    paper, revise from the result, look a term up, or change the paper you are
    preparing for. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useStored } from "@yazhi/workspace";
import type { Bi, WsLang } from "@yazhi/workspace/types";
import { GURU_META, type GuruView } from "../meta";
import type { Tier } from "../samples";
import { pick } from "@yazhi/workspace";
import { SHELL } from "./copy";
import { AppIcon, Seg } from "./kit";
import { Icon } from "@yazhi/workspace";
import { Home } from "./screens/Home";
import { Ask } from "./screens/Ask";
import { Books } from "./screens/Books";
import { Practice } from "./screens/Practice";
import { Glossary } from "./screens/Glossary";
import { Settings } from "./screens/Settings";
import "./guru.css";

export interface GuruUpload {
  id: string;
  name: string;
  book: string;
  at: string;
}

export interface GuruHistory {
  id: string;
  at: string;
  kind: "answered" | "not-in-notes" | "quiz";
  notebook: string;
  q: string;
  topic?: string;
  score?: number;
}

const LANGS: WsLang[] = ["ta", "en"];
const NAV: { id: GuruView; icon: "ask" | "book" | "practice" | "list" | "sliders" }[] = [
  { id: "home", icon: "ask" },
  { id: "books", icon: "book" },
  { id: "practice", icon: "practice" },
  { id: "glossary", icon: "list" },
];
const SECONDARY: GuruView = "settings";

interface GuruCtx {
  lang: "ta" | "en";
  t: (b: Bi | string) => string;
  setLang: (l: WsLang) => void;
  view: string;
  href: (view: string, query?: Record<string, string>) => string;
  go: (view: string, query?: Record<string, string>) => void;
  notebook: string;
  setNotebook: (id: string) => void;
  tier: Tier;
  setTier: (t: Tier) => void;
  explain: boolean;
  setExplain: (v: boolean) => void;
  look: "day" | "night";
  setLook: (v: "day" | "night") => void;
  scale: number;
  setScale: (v: number) => void;
  progress: Record<string, number>;
  markRead: (chapter: string, page: number, total: number) => void;
  history: GuruHistory[];
  record: (h: Omit<GuruHistory, "id" | "at">) => void;
  uploads: GuruUpload[];
  addUpload: (u: Omit<GuruUpload, "id" | "at">) => void;
  removeUpload: (id: string) => void;
  clear: () => void;
}

export interface GuruParams {
  q?: string;
  book?: string;
  chapter?: string;
  page?: string;
  topic?: string;
}

const Ctx = createContext<GuruCtx | null>(null);

export function useGuru() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useGuru must be used inside GuruApp");
  return ctx;
}

const TITLES: Record<string, Bi> = {
  home: { ta: "வணக்கம்", en: "Welcome" },
};

const byId = new Map(GURU_META.views.map((v) => [v.id, v]));

export function GuruApp({
  view = "home",
  params = {},
  embedded = false,
}: {
  view?: string;
  params?: GuruParams;
  /** mounted inside another surface (the /app canvas) — no rail, no page head */
  embedded?: boolean;
}) {
  const router = useRouter();

  const [lang, setLang] = useStored<WsLang>("yazhi-guru-lang", "ta");
  const [look, setLook] = useStored<"day" | "night">("yazhi-guru-look", "day");
  const [tier, setTier] = useStored<Tier>("yazhi-guru-tier", "IV");
  const [notebook, setNotebook] = useStored<string>("yazhi-guru-notebook", "g4");
  const [explain, setExplain] = useStored<boolean>("yazhi-guru-explain", true);
  const [scale, setScale] = useStored<number>("yazhi-guru-scale", 1);
  const [progress, setProgress] = useStored<Record<string, number>>("yazhi-guru-progress", {});
  const [history, setHistory] = useStored<GuruHistory[]>("yazhi-guru-history", []);
  const [uploads, setUploads] = useStored<GuruUpload[]>("yazhi-guru-uploads", []);

  const safeLang: "ta" | "en" = lang === "en" ? "en" : "ta";
  const t = useCallback((b: Bi | string) => pick(b, safeLang), [safeLang]);

  const href = useCallback(
    (target: string, query?: Record<string, string>) => {
      const base = target === "home" ? "/guru" : `/guru/${target}`;
      if (!query || Object.keys(query).length === 0) return base;
      return `${base}?${new URLSearchParams(query).toString()}`;
    },
    [],
  );
  const go = useCallback((target: string, query?: Record<string, string>) => router.push(href(target, query)), [router, href]);

  const markRead = useCallback(
    (chapter: string, page: number, total: number) => {
      const value = total > 0 && page + 1 >= total ? 1 : Math.min(1, Math.round(((page + 1) / total) * 100) / 100);
      setProgress((p) => ({ ...p, [chapter]: value }));
    },
    [setProgress],
  );

  const clear = useCallback(() => {
    setHistory([]);
    setProgress({});
    setUploads([]);
  }, [setHistory, setProgress, setUploads]);

  const addUpload = useCallback(
    (u: Omit<GuruUpload, "id" | "at">) => {
      setUploads((list) =>
        [...list, { ...u, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString() }].slice(-20),
      );
    },
    [setUploads],
  );

  const removeUpload = useCallback((id: string) => setUploads((list) => list.filter((u) => u.id !== id)), [setUploads]);

  const record = useCallback(
    (h: Omit<GuruHistory, "id" | "at">) => {
      setHistory((list) =>
        [
          ...list,
          { ...h, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString() },
        ].slice(-60),
      );
    },
    [setHistory],
  );

  const ctx = useMemo<GuruCtx>(
    () => ({
      lang: safeLang,
      t,
      setLang,
      view,
      href,
      go,
      notebook,
      setNotebook,
      tier,
      setTier,
      explain,
      setExplain,
      look,
      setLook,
      scale,
      setScale,
      progress,
      markRead,
      history,
      record,
      uploads,
      addUpload,
      removeUpload,
      clear,
    }),
    [safeLang, t, setLang, view, href, go, notebook, setNotebook, tier, setTier, explain, setExplain, look, setLook, scale, setScale, progress, markRead, history, record, uploads, addUpload, removeUpload, clear],
  );

  const current = byId.get(view) ?? GURU_META.views[0];
  const navCurrent = view === "ask" ? "home" : view;
  const title = TITLES[view] ? t(TITLES[view]) : t(current.label);
  const secondary = byId.get(SECONDARY)!;

  return (
    <Ctx.Provider value={ctx}>
      <div className="guru bub-root" data-look={look} lang={safeLang} style={{ "--read-scale": scale } as React.CSSProperties}>
        <a className="g-skip" href="#guru-main">
          {t(SHELL.skip)}
        </a>
        <div className={embedded ? "g-embedded" : "g-shell"}>
          {!embedded && (
          <aside className="g-rail">
            <div className="g-brand">
              <AppIcon />
            </div>
            <nav aria-label={t(GURU_META.name)}>
              <ul className="g-nav">
                {NAV.map((item) => {
                  const meta = byId.get(item.id)!;
                  return (
                    <li key={item.id}>
                      <Link href={href(item.id)} aria-current={navCurrent === item.id ? "page" : undefined}>
                        <Icon name={item.icon} size={20} />
                        <span>{t(meta.label)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="g-rail__foot">
              <ul className="g-nav">
                <li>
                  <Link href={href(SECONDARY)} aria-current={navCurrent === SECONDARY ? "page" : undefined}>
                    <Icon name="sliders" size={20} />
                    <span>{t(secondary.label)}</span>
                  </Link>
                </li>
              </ul>
            </div>
          </aside>
          )}

          <main className="g-main" id="guru-main">
            {!embedded && (
            <header className="g-head">
              <div className="g-head__text">
                <p className="g-kicker">{t(SHELL.app)}</p>
                <h1 className="g-title">{title}</h1>
                <p className="g-sub">{t(current.purpose)}</p>
              </div>
              <div className="g-tools">
                <Seg
                  label={t(SHELL.language)}
                  value={safeLang}
                  onChange={(v) => setLang(v)}
                  options={LANGS.map((l) => ({
                    value: l,
                    label: l === "ta" ? SHELL.languageTa.ta : SHELL.languageEn.en,
                    lang: l,
                  }))}
                />
              </div>
            </header>
            )}

            {view === "home" && <Home />}
            {view === "ask" && <Ask initial={params.q} />}
            {view === "books" && <Books book={params.book} chapter={params.chapter} page={params.page} />}
            {view === "practice" && <Practice topic={params.topic} />}
            {view === "glossary" && <Glossary />}
            {view === "settings" && <Settings />}
            {!["home", "ask", "books", "practice", "glossary", "settings"].includes(view) && (
              <div className="g-empty">{t({ ta: "இந்தப் பக்கம் இல்லை.", en: "This page does not exist." })}</div>
            )}
          </main>
        </div>
      </div>
    </Ctx.Provider>
  );
}

export function GuruText({ b }: { b: Bi }) {
  const { t } = useGuru();
  return <>{t(b)}</>;
}

export type { ReactNode };
