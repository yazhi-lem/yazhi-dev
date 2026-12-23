/* eslint-disable @next/next/no-img-element -- the official mark is the original SVG asset, drawn as-is (no Next image re-encode, no filter) */
"use client";
/** ShellFrame — the one application shell Guru, Nyaya and Kural sit on.

    Three parts, the same in every app: a full-height rail (the official
    Yazhi mark, the app's identity and its own views, Settings in the foot),
    a header (the view's name, the language switch, the look and the account)
    and the content (a main column, an optional 20rem context column).

    Each app opens in its own Clear theme: Guru mint, Nyaya butter, Kural
    peach. The theme is one attribute, `data-clear`, and the shell hands the
    theme tokens to every Bubble component through the `--bub-*` names in
    shell.css — surface, panel, tint, tint-strong, ink and ink-muted move
    together, while go stays go and stop stays stop.

    One language at a time: the caller passes the words already chosen, so
    nothing here ever puts Tamil and English side by side. */

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { motion } from "framer-motion";
import { AppIcon } from "@yazhi/bubble/ui";
import { firstGrapheme } from "@yazhi/bubble/text";
import { Icon, type IconName } from "./icons";
import type { LinkLike } from "./types";

export type AppTheme = "mint" | "butter" | "peach" | "lavender" | "sky" | "contrast" | "night";

/** The app's own theme, per the Design System Guide. The person can change
    the look (day / night) at any time; the theme belongs to the app. */
export function themeFor(id: string): AppTheme {
  switch (id) {
    case "nyaya":
      return "butter";
    case "kural":
      return "peach";
    case "kadai":
      return "butter";
    case "lavender":
      return "lavender";
    case "sky":
      return "sky";
    case "contrast":
      return "contrast";
    default:
      return "mint";
  }
}

export interface ShellNavItem {
  id: string;
  label: string;
  href: string;
  icon?: IconName;
  current?: boolean;
  /** the app tray's own mark: its first Tamil grapheme and accent */
  glyph?: string;
  accent?: string;
}

export interface ShellFrameProps {
  /** the app id — `guru`, `nyaya`, `kural`; selects the theme */
  id: string;
  lang: string;
  look: "day" | "night";
  /** the app's name in the chosen language, only one at a time */
  appName: string;
  /** the first grapheme of the app's Tamil name, for the app bubble */
  glyph?: string;
  /** one line under the name: what this app is for */
  tagline?: string;
  navLabel: string;
  nav: ShellNavItem[];
  /** the other product workspaces, as the app tray */
  appTray?: { label: string; items: ShellNavItem[] };
  settings?: ShellNavItem;
  /** the view's name and what it is for */
  title: string;
  purpose?: ReactNode;
  asideLabel?: string;
  /** the language switch, the look and the account slot */
  tools?: ReactNode;
  /** extra controls in the rail's foot (theme on phones, signed-out note) */
  railFoot?: ReactNode;
  account?: ReactNode;
  /** brand link */
  Link: LinkLike;
  brandHref?: string;
  brandLabel?: string;
  /** omit the rail and the header — the app renders inside another host */
  embedded?: boolean;
  skip?: string;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  mainRef?: RefObject<HTMLElement | null>;
  aside?: ReactNode;
  footer?: ReactNode;
  /** per-view CSS variables, e.g. Guru's --read-scale */
  style?: CSSProperties;
  children: ReactNode;
}

export function ShellFrame({
  id,
  lang,
  look,
  appName,
  glyph,
  tagline,
  navLabel,
  nav,
  appTray,
  settings,
  title,
  purpose,
  asideLabel,
  tools,
  railFoot,
  account,
  Link,
  brandHref = "/",
  brandLabel = "Yazhi home",
  embedded = false,
  skip,
  headingRef,
  mainRef,
  aside,
  footer,
  style,
  children,
}: ShellFrameProps) {
  const theme = themeFor(id);
  const glyphText = glyph ?? firstGrapheme(appName);

  // On a phone the views scroll sideways: bring the current one into sight.
  // Only the nav moves, never the page, so focus and reading place are kept.
  const navRef = useRef<HTMLElement>(null);
  const currentId = nav.find((item) => item.current)?.id;
  useEffect(() => {
    const box = navRef.current;
    const item = box?.querySelector('[aria-current="page"]');
    if (!box || !item) return;
    const a = box.getBoundingClientRect();
    const b = item.getBoundingClientRect();
    box.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
  }, [currentId, lang]);

  const brand = (
    <Link href={brandHref} className="app-brand">
      {/* the exact original asset — no filter, crop, recolour or animation.
          The plate is a fixed Cream ground, the brand's own pairing for the
          Cobalt mark, so the same blue circles read on every app theme. */}
      <span className="app-logo-plate">
        <img className="app-logo" src="/brand/yazhi-mark.svg" alt="" width={32} height={32} />
      </span>
      <span className="app-brand__word">Yazhi</span>
      <span className="app-sr">{brandLabel}</span>
    </Link>
  );

  const settingsLink = settings ? (
    <Link
      href={settings.href}
      className="app-nav__item"
      {...(settings.current ? { "aria-current": "page" as const } : {})}
    >
      <Icon name={settings.icon ?? "sliders"} size={20} />
      <span>{settings.label}</span>
    </Link>
  ) : null;

  const rail = !embedded ? (
    <aside className="app-rail" aria-label={appName}>
      {brand}

      <div className="app-identity">
        <AppIcon glyph={glyphText} label={appName} size={40} />
        <div className="app-identity__text">
          <p className="app-identity__name" lang={lang === "ta" ? "ta" : undefined}>
            {appName}
          </p>
          {tagline && <p className="app-identity__sub">{tagline}</p>}
        </div>
      </div>

      <nav className="app-nav" ref={navRef} aria-label={navLabel}>
        <ul>
          {nav.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="app-nav__item"
                {...(item.current ? { "aria-current": "page" as const } : {})}
              >
                {item.current && <motion.span aria-hidden layoutId="app-nav-active" className="app-nav__active" transition={{ type: "spring", stiffness: 120, damping: 20 }} />}
                {item.icon && <Icon name={item.icon} size={20} />}
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {appTray && (
        <div className="app-tray" aria-label={appTray.label}>
          <p className="app-tray__label" lang={lang === "ta" ? "ta" : lang === "te" ? "te" : "en"}>{appTray.label}</p>
          <ul>
            {appTray.items.map((item) => (
              <li key={item.id}>
                <Link href={item.href} className="app-tray__item" aria-label={item.label} {...(item.current ? { "aria-current": "page" as const } : {})}>
                  {item.current && <motion.span aria-hidden layoutId="app-tray-active" className="app-tray__active" transition={{ type: "spring", stiffness: 120, damping: 20 }} />}
                  <span className="app-tray__dot" style={{ background: item.accent }} aria-hidden>
                    {item.glyph}
                  </span>
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="app-rail__foot">
        {settingsLink}
        {railFoot}
        {account}
      </div>
    </aside>
  ) : null;

  return (
    <div className="app-root bub-root" data-app={id} data-clear={theme} data-look={look} lang={lang} style={style}>
      <div className="app-ambient" aria-hidden>
        <span className="app-ambient__orb app-ambient__orb--a" />
        <span className="app-ambient__orb app-ambient__orb--b" />
        <span className="app-ambient__orb app-ambient__orb--c" />
        <span className="app-ambient__bubble app-ambient__bubble--a" />
        <span className="app-ambient__bubble app-ambient__bubble--b" />
        <span className="app-ambient__bubble app-ambient__bubble--c" />
        <span className="app-ambient__bubble app-ambient__bubble--d" />
        <span className="app-ambient__bubble app-ambient__bubble--e" />
        <span className="app-ambient__bubble app-ambient__bubble--f" />
      </div>

      {skip && (
        <a className="app-skip" href="#app-main">
          {skip}
        </a>
      )}

      {rail}

      <div className="app-body">
        {!embedded && (
          <header className="app-top">
            <div className="app-top__text">
              <p className="app-kicker">
                <Icon name="ask" size={14} />
                <span>{appName}</span>
              </p>
              <h1 className="app-title" ref={headingRef} tabIndex={-1} lang={lang === "ta" ? "ta" : undefined}>
                {title}
              </h1>
            </div>
            {tools && <div className="app-tools">{tools}</div>}
          </header>
        )}

        <main className="app-main" id="app-main" ref={mainRef} tabIndex={-1}>
          {purpose && <p className="app-purpose">{purpose}</p>}
          <div className={aside ? "app-split" : "app-single"}>
            <div className="app-col">{children}</div>
            {aside && (
              <aside className="app-aside" aria-label={asideLabel}>
                {aside}
              </aside>
            )}
          </div>
        </main>

        {footer && <footer className="app-foot">{footer}</footer>}
      </div>
    </div>
  );
}
