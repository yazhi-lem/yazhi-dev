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
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useStored } from "@yazhi/workspace";
import type { Bi, LinkLike, WsLang } from "@yazhi/workspace/types";
import { GURU_META, type GuruView } from "../meta";
import { WORKSPACES } from "../../meta";
import { keepKnown, localDay, mark, type Missed } from "../revision";
import { QUIZ, type Tier } from "../samples";
import { pick, ShellFrame } from "@yazhi/workspace";
import { firstGrapheme } from "@yazhi/bubble/text";
import { SHELL } from "./copy";
import { Seg } from "./kit";
import { MissionMenu } from "@/components/mission/Mission";
import { Home } from "./screens/Home";
import { Ask } from "./screens/Ask";
import { Books } from "./screens/Books";
import { Practice } from "./screens/Practice";
import { Glossary } from "./screens/Glossary";
import { Settings } from "./screens/Settings";
import "./guru.css";

const isQuizQuestion = (id: string) => QUIZ.some((q) => q.id === id);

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
  /** quiz questions missed before, with the day each is due again */
  missed: Missed[];
  markQuestion: (id: string, correct: boolean) => void;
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

const RouteLink: LinkLike = ({ href, className, children, ...rest }) => (
  <Link href={href} className={className} {...rest}>
    {children}
  </Link>
);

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

  const [missed, setMissed] = useStored<Missed[]>("yazhi-guru-missed", []);

  const safeLang: "ta" | "en" = lang === "en" ? "en" : "ta";
  const t = useCallback((b: Bi | string) => pick(b, safeLang), [safeLang]);

  // Keep the document language honest for screen readers, the Tamil font
  // stack and `:lang()` line-height after the person switches language.
  useEffect(() => {
    const apply = () => {
      document.documentElement.lang = safeLang;
    };
    apply();
    const id = window.setTimeout(apply, 0);
    return () => window.clearTimeout(id);
  }, [safeLang]);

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
    setMissed([]);
  }, [setHistory, setProgress, setUploads, setMissed]);

  const markQuestion = useCallback(
    (id: string, correct: boolean) =>
      setMissed((list) => mark(keepKnown(list, isQuizQuestion), id, correct, localDay(new Date()))),
    [setMissed],
  );

  // Drop stored entries for questions no longer in the set (see keepKnown).
  useEffect(() => {
    setMissed((list) => keepKnown(list, isQuizQuestion));
  }, [setMissed]);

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
      missed,
      markQuestion,
      uploads,
      addUpload,
      removeUpload,
      clear,
    }),
    [safeLang, t, setLang, view, href, go, notebook, setNotebook, tier, setTier, explain, setExplain, look, setLook, scale, setScale, progress, markRead, history, record, missed, markQuestion, uploads, addUpload, removeUpload, clear],
  );

  const current = byId.get(view) ?? GURU_META.views[0];
  const navCurrent = view === "ask" ? "home" : view;
  const title = TITLES[view] ? t(TITLES[view]) : t(current.label);
  const secondary = byId.get(SECONDARY)!;

  const appTray = {
    label: t({ ta: "பணியிடங்கள்", en: "Workspaces", te: "వర్క్‌స్పేస్‌లు" }),
    items: WORKSPACES.map((w) => ({
      id: w.id,
      label: safeLang === "en" ? w.name : w.taName,
      href: w.base,
      glyph: firstGrapheme(w.taName),
      accent: `var(--accent-${w.id}, var(--accent))`,
      current: w.id === GURU_META.id,
    })),
  };

  const nav = NAV.map((item) => {
    const meta = byId.get(item.id)!;
    return { id: item.id, label: t(meta.label), href: href(item.id), icon: item.icon, current: navCurrent === item.id };
  });

  return (
    <Ctx.Provider value={ctx}>
      <ShellFrame
        id="guru"
        lang={safeLang}
        look={look}
        appName={safeLang === "en" ? GURU_META.name : GURU_META.taName}
        tagline={t(GURU_META.tagline)}
        navLabel={`${safeLang === "en" ? GURU_META.name : GURU_META.taName} · ${t(SHELL.views)}`}
        nav={nav}
        appTray={appTray}
        settings={{ id: "settings", label: t(secondary.label), href: href(SECONDARY), icon: "sliders", current: navCurrent === SECONDARY }}
        title={title}
        purpose={t(current.purpose)}
        skip={t(SHELL.skip)}
        embedded={embedded}
        Link={RouteLink}
        tools={
          <>
            <Seg
              label={t(SHELL.language)}
              value={safeLang}
              onChange={(v) => setLang(v)}
              options={LANGS.map((l) => ({
                value: l,
                label: t(l === "ta" ? SHELL.languageTa : SHELL.languageEn),
                lang: l,
              }))}
            />
            <Seg
              label={t(SHELL.theme)}
              value={look}
              onChange={(v) => setLook(v as "day" | "night")}
              options={[
                { value: "day", label: t(SHELL.day) },
                { value: "night", label: t(SHELL.night) },
              ]}
            />
            <MissionMenu size={34} />
          </>
        }
        style={{ "--read-scale": scale } as React.CSSProperties}
      >
        {view === "home" && <Home />}
        {view === "ask" && <Ask initial={params.q} />}
        {view === "books" && <Books book={params.book} chapter={params.chapter} page={params.page} />}
        {view === "practice" && <Practice topic={params.topic} />}
        {view === "glossary" && <Glossary />}
        {view === "settings" && <Settings />}
        {!["home", "ask", "books", "practice", "glossary", "settings"].includes(view) && (
          <div className="g-empty">{t({ ta: "இந்தப் பக்கம் இல்லை.", en: "This page does not exist." })}</div>
        )}
      </ShellFrame>
    </Ctx.Provider>
  );
}

export function GuruText({ b }: { b: Bi }) {
  const { t } = useGuru();
  return <>{t(b)}</>;
}

export type { ReactNode };
