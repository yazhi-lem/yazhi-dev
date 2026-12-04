"use client";
import type { ReactNode } from "react";
import { AppIcon, Card, Chip, Inline, List, Row } from "@yazhi/bubble/ui";
import { firstGrapheme } from "@yazhi/bubble/text";
import { LangToggle, useWsLang } from "./lang";
import type { LinkLike, WorkspaceMeta } from "./types";
import "./workspace.css";

/** All the product workspaces on one page: what each is for, who owns it,
    where it stands, its views and its workflows. */
export function WorkspaceLauncher({ workspaces, Link, account, home }: { workspaces: WorkspaceMeta[]; Link: LinkLike; account?: ReactNode; home?: ReactNode }) {
  const { lang, setLang, t } = useWsLang(["ta", "en", "te"]);
  return (
    <div className="ws-root bub-root" data-look="day" lang={lang}>
      <a className="ws-skip" href="#ws-main">
        {t({ ta: "உள்ளடக்கத்துக்குச் செல்", en: "Skip to content", te: "విషయానికి వెళ్ళు" })}
      </a>
      <header className="ws-header">
        <div className="ws-bar">
          <div className="ws-brand">
            {home}
            <div className="ws-names">
              <h1 className="ws-name">{t({ ta: "பணியிடங்கள்", en: "Workspaces", te: "వర్క్‌స్పేస్‌లు" })}</h1>
              <p className="ws-tagline">{t({ ta: "ஒரே தளம், ஒவ்வொரு தயாரிப்புக்கும் ஒரு பணியிடம்", en: "One shell, one workspace per product", te: "ఒకే షెల్, ప్రతి ఉత్పత్తికి ఒక వర్క్‌స్పేస్" })}</p>
            </div>
          </div>
          <div className="ws-tools">
            <LangToggle available={["ta", "en", "te"]} lang={lang} onChange={setLang} />
            {account}
          </div>
        </div>
      </header>

      <main id="ws-main" className="ws-main" tabIndex={-1}>
        <div style={{ display: "grid", gap: "1.25rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 24rem), 1fr))" }}>
          {workspaces.map((w) => {
            const local = lang === "te" && w.teName ? w.teName : w.taName;
            return (
              <Card key={w.id} as="article">
                <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                  <AppIcon glyph={firstGrapheme(local)} label={w.name} size={48} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h2 className="bub-section__title" style={{ fontSize: "1.375rem" }} lang={lang === "ta" ? "ta" : undefined}>
                      {lang === "en" ? w.name : local}
                    </h2>
                    <p className="bub-section__sub" style={{ marginTop: "0.25rem" }}>{t(w.tagline)}</p>
                  </div>
                  <Chip tone={w.runtime === "device" ? "go" : undefined}>
                    {t(
                      w.runtime === "device"
                        ? { ta: "சாதனத்திலேயே", en: "On device", te: "పరికరంలోనే" }
                        : { ta: "yazhi-api வழியாக", en: "Through yazhi-api", te: "yazhi-api ద్వారా" },
                    )}
                  </Chip>
                </div>

                <List>
                  <Row title={t({ ta: "உரிமையாளர்", en: "Owner", te: "యజమాని" })}><span className="bub-muted">{w.owner}</span></Row>
                  <Row title={t({ ta: "நிலை", en: "Status", te: "స్థితి" })}><span className="bub-muted">{t(w.status)}</span></Row>
                  <Row title={t({ ta: "முன்னோட்டம்", en: "Pilot", te: "పైలట్" })}><span className="bub-muted">{t(w.pilot)}</span></Row>
                </List>

                <div>
                  <p className="bub-label" style={{ marginBottom: "0.4rem" }}>{t({ ta: "பார்வைகள்", en: "Views", te: "వీక్షణలు" })}</p>
                  <Inline>
                    {w.views.map((v, i) => (
                      <Link key={v.id} href={i === 0 ? w.base : `${w.base}/${v.id}`} className="bub-btn bub-btn--soft bub-btn--sm">
                        {t(v.label)}
                      </Link>
                    ))}
                  </Inline>
                </div>

                <div>
                  <p className="bub-label" style={{ marginBottom: "0.4rem" }}>{t({ ta: "பணிவழிகள்", en: "Workflows", te: "వర్క్‌ఫ్లోలు" })}</p>
                  <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: "0.25rem" }}>
                    {w.workflows.map((f) => (
                      <li key={f.id} style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "baseline", fontSize: "0.875rem" }}>
                        {t(f.title)}
                        <span className="bub-muted" style={{ fontSize: "0.8125rem" }}>
                          {t(f.who)} · {f.steps.length} {t({ ta: "படிகள்", en: "steps", te: "దశలు" })}
                          {f.length ? ` · ${f.length}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.75rem" }}>
                  <Inline>
                    {w.agents.map((a) => (
                      <Chip key={a}>{a}</Chip>
                    ))}
                    {w.mountsIn && (() => {
                      const host = workspaces.find((x) => x.id === w.mountsIn);
                      const hostName = !host ? w.mountsIn : lang === "en" ? host.name : lang === "te" && host.teName ? host.teName : host.taName;
                      return <Chip>{t({ ta: "உள்ளே", en: "inside", te: "లోపల" })} {hostName}</Chip>;
                    })()}
                  </Inline>
                  <Link href={w.base} className="bub-btn bub-btn--go">
                    {t({ ta: "திற", en: "Open", te: "తెరువు" })} {local}
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </main>

      <footer className="ws-foot">
        {t({
          ta: "ஒவ்வொரு பணியிடமும் yazhi-api வழியாக மட்டுமே மாதிரியை அடையும். மாதிரித் தரவு மட்டும்.",
          en: "Every workspace reaches a model only through yazhi-api. Sample data only.",
          te: "ప్రతి వర్క్‌స్పేస్ yazhi-api ద్వారా మాత్రమే మోడల్‌ను చేరుతుంది. నమూనా డేటా మాత్రమే.",
        })}
      </footer>
    </div>
  );
}
