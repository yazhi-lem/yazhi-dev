"use client";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, IconButton, Segmented } from "@yazhi/bubble/ui";
import { firstGrapheme } from "@yazhi/bubble/text";
import { TEXT_SIZES, useDialogFocus, useSlashToAsk, useTextSize, type TextSize } from "./a11y";
import { CustomizeDrawer } from "./Customize";
import { Icon } from "./icons";
import { LangToggle, useWsLang } from "./lang";
import { appendAudit } from "./pettagam";
import { useWorkspacePrefs } from "./prefs";
import { ShellFrame, type ShellNavItem } from "./ShellFrame";
import { useStored } from "./store";
import type { Bi, LinkLike, ModuleContext, WorkspaceManifest, WorkspaceMeta } from "./types";
import "./workspace.css";

const PlainLink: LinkLike = ({ href, className, children, ...rest }) => (
  <a href={href} className={className} {...rest}>
    {children}
  </a>
);

const L = {
  skip: { ta: "உள்ளடக்கத்துக்குச் செல்", en: "Skip to content", te: "విషయానికి వెళ్ళు" },
  views: { ta: "பார்வைகள்", en: "Views", te: "వీక్షణలు" },
  customize: { ta: "தனிப்பயனாக்கு", en: "Customize", te: "అనుకూలీకరించు" },
  display: { ta: "காட்சி", en: "Display", te: "ప్రదర్శన" },
  textSize: { ta: "எழுத்தின் அளவு", en: "Text size", te: "అక్షర పరిమాణం" },
  theme: { ta: "தோற்றம்", en: "Look", te: "రూపం" },
  day: { ta: "பகல்", en: "Day", te: "పగలు" },
  night: { ta: "இரவு", en: "Night", te: "రాత్రి" },
  language: { ta: "மொழி", en: "Language", te: "భాష" },
  slash: { ta: "/ அழுத்தினால் கேள்விப் பெட்டிக்குச் செல்லும்", en: "Press / to jump to the question box", te: "/ నొక్కితే ప్రశ్న పెట్టెకు వెళ్తుంది" },
  side: { ta: "பக்கத் தொகுதிகள்", en: "Sources and context", te: "మూలాలు మరియు సందర్భం" },
  empty: { ta: "இந்தப் பார்வையில் எதுவும் காட்டப்படவில்லை.", en: "Nothing is shown on this view.", te: "ఈ వీక్షణలో ఏమీ చూపబడలేదు." },
  add: { ta: "தொகுதிகளைச் சேர்", en: "Add modules", te: "మాడ్యూల్స్ జోడించు" },
  allWorkspaces: { ta: "எல்லாப் பணியிடங்களும்", en: "All workspaces", te: "అన్ని వర్క్‌స్పేస్‌లు" },
  apps: { ta: "பணியிடங்கள்", en: "Workspaces", te: "వర్క్‌స్పేస్‌లు" },
  sample: { ta: "மாதிரித் தரவு", en: "Sample data", te: "నమూనా డేటా" },
  india: { ta: "தரவு இந்தியாவிலேயே இருக்கும்", en: "Data stays in India", te: "డేటా భారత్‌లోనే ఉంటుంది" },
  cited: { ta: "ஒவ்வொரு பதிலும் மூலத்துடன், அல்லது “தெரியவில்லை”", en: "Every answer cited, or it says it doesn't know", te: "ప్రతి సమాధానానికి మూలం, లేదా “తెలియదు”" },
  draft: { ta: "தமிழ், தெலுங்கு: தாய்மொழியாளர் மதிப்பாய்வுக்குக் காத்திருக்கும் வரைவு", en: "Tamil and Telugu are drafts awaiting native review", te: "తమిళం, తెలుగు: స్థానిక సమీక్ష కోసం వేచి ఉన్న ముసాయిదాలు" },
  device: { ta: "சாதனத்திலேயே", en: "On device", te: "పరికరంలోనే" },
  api: { ta: "yazhi-api வழியாக", en: "Through yazhi-api", te: "yazhi-api ద్వారా" },
} satisfies Record<string, Bi>;

/** The shared bilingual shell every product workspace sits on: the rail with
    the official mark and the workspace's own views, the header with the
    language switch, the look and the person's controls, then the content —
    a main column and an optional context column. */
export function WorkspaceShell({
  manifest,
  viewId,
  Link = PlainLink,
  navigate,
  viewHref,
  account,
  home,
  apps,
}: {
  manifest: WorkspaceManifest;
  viewId?: string;
  Link?: LinkLike;
  navigate?: (href: string) => void;
  viewHref?: (viewId: string) => string;
  account?: ReactNode;
  home?: ReactNode;
  /** every product workspace, for the app tray */
  apps?: WorkspaceMeta[];
}) {
  const view = manifest.views.find((v) => v.id === viewId) ?? manifest.views[0];
  const { lang, setLang, t } = useWsLang(manifest.languages);
  const prefs = useWorkspacePrefs(manifest);
  const { size, setSize } = useTextSize();
  const [look, setLook] = useStored<"day" | "night">("yazhi-ws-look", "day");
  const [drawer, setDrawer] = useState(false);
  const closeDrawer = useCallback(() => setDrawer(false), []);
  const [display, setDisplay] = useState(false);
  const closeDisplay = useCallback(() => setDisplay(false), []);
  const page = useRef<HTMLDivElement>(null);
  useSlashToAsk(page);

  const href = useCallback(
    (id: string) => viewHref?.(id) ?? (id === manifest.views[0].id ? manifest.base : `${manifest.base}/${id}`),
    [manifest, viewHref],
  );
  const go = useCallback((id: string) => (navigate ?? ((h: string) => window.location.assign(h)))(href(id)), [navigate, href]);
  const log = useCallback((what: string, sources?: string[]) => appendAudit(manifest.id, what, sources), [manifest.id]);
  const ctx: ModuleContext = useMemo(
    () => ({ meta: manifest, view, lang, t, log, href, go, Link, workflows: prefs.workflows }),
    [manifest, view, lang, t, log, href, go, Link, prefs.workflows],
  );

  const layout = prefs.layoutFor(view.id);
  const localName = lang === "te" && manifest.teName ? manifest.teName : manifest.taName;
  const appName = lang === "en" ? manifest.name : localName;

  const appTray = apps && apps.length > 0
    ? {
        label: t(L.apps),
        items: apps.map((w) => {
          const wLocal = lang === "te" && w.teName ? w.teName : w.taName;
          return {
            id: w.id,
            label: lang === "en" ? w.name : wLocal,
            href: w.base,
            glyph: firstGrapheme(wLocal),
            accent: `var(--accent-${w.id}, var(--accent))`,
            current: w.id === manifest.id,
          };
        }),
      }
    : undefined;

  const render = (id: string) => {
    const m = manifest.modules[id];
    if (!m) return null;
    const C = m.component;
    return (
      <div key={id} data-module={id}>
        <C ctx={ctx} />
      </div>
    );
  };

  const settingsView = manifest.views.find((v) => v.id === "settings");
  const nav: ShellNavItem[] = manifest.views
    .filter((v) => v.id !== "settings")
    .map((v) => ({
      id: v.id,
      label: t(v.label),
      href: href(v.id),
      icon: v.icon,
      current: v.id === view.id,
    }));
  const settings: ShellNavItem | undefined = settingsView
    ? { id: "settings", label: t(settingsView.label), href: href("settings"), icon: "sliders", current: view.id === "settings" }
    : undefined;

  const tools = (
    <>
      <LangToggle full available={manifest.languages} lang={lang} onChange={setLang} label={t(L.language)} />
      <Segmented
        label={t(L.theme)}
        value={look}
        onChange={(v) => setLook(v as "day" | "night")}
        options={[
          { value: "day", label: t(L.day) },
          { value: "night", label: t(L.night) },
        ]}
      />
      <span className="app-pop-wrap">
        <IconButton
          label={t(L.display)}
          size="sm"
          tone="soft"
          aria-haspopup="dialog"
          aria-expanded={display}
          onClick={() => setDisplay((v) => !v)}
        >
          <Icon name="type" size={18} />
        </IconButton>
        {display && <DisplayPanel t={t} onClose={closeDisplay} size={size} setSize={setSize} look={look} setLook={setLook} />}
      </span>
      <Button size="sm" tone="soft" icon={<Icon name="sliders" size={16} />} onClick={() => setDrawer(true)}>
        {t(L.customize)}
      </Button>
      {account}
    </>
  );

  return (
    <ShellFrame
      id={manifest.id}
      lang={lang}
      look={look}
      appName={appName}
      tagline={t(manifest.tagline)}
      navLabel={`${appName} · ${t(L.views)}`}
      nav={nav}
      appTray={appTray}
      settings={settings}
      skip={t(L.skip)}
      title={t(view.label)}
      purpose={t(view.purpose)}
      asideLabel={t(L.side)}
      tools={tools}
      Link={Link}
      railFoot={
        <>
          {home}
          <span className="app-nav__item app-rail__note" aria-hidden>
            <Icon name="shield" size={18} />
            <span>{t(manifest.runtime === "device" ? L.device : L.api)}</span>
          </span>
        </>
      }
      mainRef={page}
      footer={<>{t(L.sample)} · {t(L.india)} · {t(L.cited)} · {t(L.draft)}</>}
      aside={
        layout.aside.length > 0 ? (
          <>
            <h2 className="app-sr">{t(L.side)}</h2>
            {layout.aside.map(render)}
          </>
        ) : undefined
      }
    >
      {layout.main.length + layout.aside.length === 0 ? (
        <div className="ws-empty">
          <p>{t(L.empty)}</p>
          <Button tone="go" size="sm" onClick={() => setDrawer(true)}>
            {t(L.add)}
          </Button>
        </div>
      ) : (
        <>
          <h2 className="app-sr">{t(view.label)}</h2>
          {layout.main.map(render)}
        </>
      )}

      {drawer && <CustomizeDrawer open manifest={manifest} view={view} prefs={prefs} t={t} onClose={closeDrawer} />}
    </ShellFrame>
  );
}

/** Display: reading size and look — one press away, signed in or not. The
    language switch already sits in the header. */
function DisplayPanel({
  t,
  onClose,
  size,
  setSize,
  look,
  setLook,
}: {
  t: (b: Bi | string) => string;
  onClose: () => void;
  size: TextSize;
  setSize: (s: TextSize) => void;
  look: "day" | "night";
  setLook: (v: "day" | "night") => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, onClose);
  return (
    <div ref={ref} role="dialog" aria-label={t(L.display)} tabIndex={-1} className="app-pop">
      <div>
        <p className="app-pop__label">{t(L.textSize)}</p>
        <Segmented
          label={t(L.textSize)}
          value={String(size)}
          onChange={(v) => setSize(Number(v) as TextSize)}
          options={TEXT_SIZES.map((s, i) => ({ value: String(s), label: ["A", "A+", "A++"][i] }))}
        />
      </div>
      <div>
        <p className="app-pop__label">{t(L.theme)}</p>
        <Segmented
          label={t(L.theme)}
          value={look}
          onChange={(v) => setLook(v as "day" | "night")}
          options={[
            { value: "day", label: t(L.day) },
            { value: "night", label: t(L.night) },
          ]}
        />
      </div>
    </div>
  );
}
