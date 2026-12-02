"use client";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { AppIcon, Button, Chip, IconButton, Segmented } from "@yazhi/bubble/ui";
import { firstGrapheme } from "@yazhi/bubble/text";
import { TEXT_SIZES, useDialogFocus, useSlashToAsk, useTextSize, type TextSize } from "./a11y";
import { CustomizeDrawer } from "./Customize";
import { Icon } from "./icons";
import { LangToggle, useWsLang } from "./lang";
import { appendAudit } from "./pettagam";
import { useWorkspacePrefs } from "./prefs";
import { useStored } from "./store";
import type { Bi, LinkLike, ModuleContext, WorkspaceManifest } from "./types";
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
  slash: { ta: "/ அழுத்தினால் கேள்விப் பெட்டிக்குச் செல்லும்", en: "Press / to jump to the question box", te: "/ నొక్కితే ప్రశ్న పెట్టెకు వెళ్తుంది" },
  side: { ta: "பக்கத் தொகுதிகள்", en: "Side modules", te: "పక్క మాడ్యూల్స్" },
  empty: { ta: "இந்தப் பார்வையில் எதுவும் காட்டப்படவில்லை.", en: "Nothing is shown on this view.", te: "ఈ వీక్షణలో ఏమీ చూపబడలేదు." },
  add: { ta: "தொகுதிகளைச் சேர்", en: "Add modules", te: "మాడ్యూల్స్ జోడించు" },
  india: { ta: "தரவு இந்தியாவிலேயே இருக்கும்", en: "Data stays in India", te: "డేటా భారత్‌లోనే ఉంటుంది" },
  cited: { ta: "ஒவ்வொரு பதிலும் மூலத்துடன், அல்லது “தெரியவில்லை”", en: "Every answer cited, or it says it doesn't know", te: "ప్రతి సమాధానానికి మూలం, లేదా “తెలియదు”" },
  draft: { ta: "தமிழ், தெலுங்கு: தாய்மொழியாளர் மதிப்பாய்வுக்குக் காத்திருக்கும் வரைவு", en: "Tamil and Telugu are drafts awaiting native review", te: "తమిళం, తెలుగు: స్థానిక సమీక్ష కోసం వేచి ఉన్న ముసాయిదాలు" },
  device: { ta: "சாதனத்திலேயே", en: "On device", te: "పరికరంలోనే" },
  api: { ta: "yazhi-api வழியாக", en: "Through yazhi-api", te: "yazhi-api ద్వారా" },
} satisfies Record<string, Bi>;

/** The shared bilingual shell every product workspace sits on: a sticky
    header, the workspace's views as tabs (a bottom bar on phones), and the
    person's controls — language, text size, look and Customize. */
export function WorkspaceShell({
  manifest,
  viewId,
  Link = PlainLink,
  navigate,
  viewHref,
  account,
  home,
  embeddedIn,
}: {
  manifest: WorkspaceManifest;
  viewId?: string;
  Link?: LinkLike;
  navigate?: (href: string) => void;
  viewHref?: (viewId: string) => string;
  account?: ReactNode;
  home?: ReactNode;
  embeddedIn?: string;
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

  return (
    <div className="ws-root bub-root" data-look={look} lang={lang}>
      <a className="ws-skip" href="#ws-main">
        {t(L.skip)}
      </a>

      <header className="ws-header">
        <div className="ws-bar">
          <div className="ws-brand">
            {home}
            <AppIcon glyph={firstGrapheme(localName)} label={manifest.name} size={40} />
            <div className="ws-names">
              <p className="ws-name">
                {lang === "en" ? manifest.name : localName}
                <span>{lang === "en" ? localName : manifest.name}</span>
              </p>
              <p className="ws-tagline">
                {t(manifest.tagline)}
                {embeddedIn && <em> · {embeddedIn}</em>}
              </p>
            </div>
          </div>

          <div className="ws-tools">
            <span className="ws-runtime">
              <Chip tone={manifest.runtime === "device" ? "go" : undefined}>{t(manifest.runtime === "device" ? L.device : L.api)}</Chip>
            </span>
            <span className="ws-lang">
              <LangToggle available={manifest.languages} lang={lang} onChange={setLang} />
            </span>
            <div className="ws-pop-wrap">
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
              {display && (
                <DisplayPanel t={t} onClose={closeDisplay} size={size} setSize={setSize} look={look} setLook={setLook} lang={<LangToggle available={manifest.languages} lang={lang} onChange={setLang} />} />
              )}
            </div>
            <Button size="sm" tone="soft" icon={<Icon name="sliders" size={16} />} onClick={() => setDrawer(true)}>
              {t(L.customize)}
            </Button>
            {account}
          </div>
        </div>

        <nav aria-label={`${manifest.name} · ${t(L.views)}`} className="ws-tabs">
          {manifest.views.map((v) => {
            const on = v.id === view.id;
            return (
              <Link key={v.id} href={href(v.id)} aria-current={on ? "page" : undefined} className="ws-tab">
                {v.icon && <Icon name={v.icon} size={16} />}
                {t(v.label)}
              </Link>
            );
          })}
        </nav>
      </header>

      <main id="ws-main" ref={page} className="ws-main" tabIndex={-1}>
        <h1 className="bub-sr">
          {manifest.name} — {t(view.label)}
        </h1>
        <p className="ws-purpose">{t(view.purpose)}</p>

        {layout.main.length + layout.aside.length === 0 ? (
          <div className="ws-empty">
            <p>{t(L.empty)}</p>
            <Button tone="go" size="sm" onClick={() => setDrawer(true)}>
              {t(L.add)}
            </Button>
          </div>
        ) : (
          <div className={layout.aside.length && layout.main.length ? "ws-layout ws-layout--aside" : "ws-layout"}>
            {layout.main.length > 0 && (
              <div className="ws-col">
                <h2 className="bub-sr">{t(view.label)}</h2>
                {layout.main.map(render)}
              </div>
            )}
            {layout.aside.length > 0 && (
              <aside aria-label={t(L.side)} className="ws-col">
                <h2 className="bub-sr">{t(L.side)}</h2>
                {layout.aside.map(render)}
              </aside>
            )}
          </div>
        )}
      </main>

      <footer className="ws-foot">
        <span lang="ta">மாதிரித் தரவு</span> · Sample data · {t(L.india)} · {t(L.cited)} · † {t(L.draft)} · {t(L.slash)}
      </footer>

      <nav aria-label={`${manifest.name} · ${t(L.views)}`} className="ws-mobile-tabs">
        <ul style={{ gridTemplateColumns: `repeat(${manifest.views.length}, minmax(0, 1fr))` }}>
          {manifest.views.map((v) => {
            const on = v.id === view.id;
            return (
              <li key={v.id}>
                <Link href={href(v.id)} aria-current={on ? "page" : undefined}>
                  {v.icon && <Icon name={v.icon} size={20} />}
                  <span>{t(v.label)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {drawer && <CustomizeDrawer open manifest={manifest} view={view} prefs={prefs} t={t} onClose={closeDrawer} />}
    </div>
  );
}

/** Display: language (on phones), reading size and look — one press away. */
function DisplayPanel({
  t,
  onClose,
  size,
  setSize,
  look,
  setLook,
  lang,
}: {
  t: (b: Bi | string) => string;
  onClose: () => void;
  size: TextSize;
  setSize: (s: TextSize) => void;
  look: "day" | "night";
  setLook: (v: "day" | "night") => void;
  lang: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, onClose);
  return (
    <div ref={ref} role="dialog" aria-label={t(L.display)} tabIndex={-1} className="ws-pop">
      <div className="ws-pop__lang">
        <p className="bub-label" style={{ marginBottom: "0.4rem" }}>
          {t({ ta: "மொழி", en: "Language", te: "భాష" })}
        </p>
        {lang}
      </div>
      <div>
        <p className="bub-label" style={{ marginBottom: "0.4rem" }}>
          {t(L.textSize)}
        </p>
        <Segmented
          label={t(L.textSize)}
          value={String(size)}
          onChange={(v) => setSize(Number(v) as TextSize)}
          options={TEXT_SIZES.map((s, i) => ({ value: String(s), label: ["A", "A+", "A++"][i] }))}
        />
      </div>
      <div>
        <p className="bub-label" style={{ marginBottom: "0.4rem" }}>
          {t(L.theme)}
        </p>
        <Segmented
          label={t(L.theme)}
          value={look}
          onChange={setLook}
          options={[
            { value: "day", label: t(L.day) },
            { value: "night", label: t(L.night) },
          ]}
        />
      </div>
    </div>
  );
}
