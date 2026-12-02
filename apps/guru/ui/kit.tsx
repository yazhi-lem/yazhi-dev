"use client";
/** The small set of parts every Guru screen is built from. One card, one
    section head, one button pair: nothing here draws its own colour, so a
    screen cannot drift from the shell's design. */
import type { CSSProperties, ReactNode } from "react";
import { Icon, type IconName } from "@yazhi/workspace";
import type { Bi } from "@yazhi/workspace/types";

/** "2 அத்தியாயங்கள்" / "1 chapter" — Tamil and English both inflect, so a
    count always brings its own pair of forms. */
export function many(n: number, t: (b: Bi | string) => string, forms: { ta: readonly [string, string]; en: readonly [string, string] }): string {
  const word = n === 1 ? { ta: forms.ta[0], en: forms.en[0] } : { ta: forms.ta[1], en: forms.en[1] };
  return `${n} ${t(word)}`;
}

export const WORDS = {
  chapters: { ta: ["அத்தியாயம்", "அத்தியாயங்கள்"], en: ["chapter", "chapters"] },
  pages: { ta: ["பக்கம்", "பக்கங்கள்"], en: ["page", "pages"] },
  sources: { ta: ["மூலம்", "மூலங்கள்"], en: ["source", "sources"] },
  questions: { ta: ["கேள்வி", "கேள்விகள்"], en: ["question", "questions"] },
  terms: { ta: ["சொல்", "சொற்கள்"], en: ["term", "terms"] },
  books: { ta: ["நூல்", "நூல்கள்"], en: ["book", "books"] },
} as const;

export function AppIcon({ size = 48, label = "குரு" }: { size?: number; label?: string }) {
  return (
    <span
      className="g-appicon"
      role="img"
      aria-label={label}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      குரு
    </span>
  );
}

export function Card({
  children,
  tone,
  className = "",
  as: As = "section",
  labelledBy,
}: {
  children: ReactNode;
  tone?: "tint";
  className?: string;
  as?: "section" | "div" | "article" | "aside";
  labelledBy?: string;
}) {
  return (
    <As className={`g-card ${tone === "tint" ? "g-card--tint" : ""} ${className}`.trim()} aria-labelledby={labelledBy}>
      {children}
    </As>
  );
}

export function Sec({
  icon,
  kicker,
  title,
  sub,
  id,
  action,
}: {
  icon?: IconName;
  kicker?: string;
  title: string;
  sub?: string;
  id?: string;
  action?: ReactNode;
}) {
  return (
    <div className="g-sec">
      <div className={action ? "g-sec__row" : undefined}>
        <div className="g-sec">
          {kicker && (
            <p className="g-sec__kicker">
              {icon && <Icon name={icon} size={16} />}
              {kicker}
            </p>
          )}
          <h2 className="g-sec__title" id={id}>
            {title}
          </h2>
        </div>
        {action}
      </div>
      {sub && <p className="g-sec__sub">{sub}</p>}
    </div>
  );
}

type BtnTone = "go" | "soft" | "stop";

export function Btn({
  tone = "soft",
  size,
  icon,
  children,
  className = "",
  ...rest
}: {
  tone?: BtnTone;
  size?: "sm";
  icon?: IconName;
  children: ReactNode;
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`g-btn g-btn--${tone} ${size === "sm" ? "g-btn--sm" : ""} ${className}`.trim()}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === "sm" ? 16 : 18} />}
      {children}
    </button>
  );
}

export function BtnLink({
  href,
  tone = "soft",
  size,
  icon,
  children,
  className = "",
  current,
  Link,
}: {
  href: string;
  tone?: BtnTone;
  size?: "sm";
  icon?: IconName;
  children: ReactNode;
  className?: string;
  current?: boolean;
  Link: (p: { href: string; className?: string; children: ReactNode; "aria-current"?: "page" }) => ReactNode;
}) {
  return (
    <Link href={href} className={`g-btn g-btn--${tone} ${size === "sm" ? "g-btn--sm" : ""} ${className}`.trim()}>
      {icon && <Icon name={icon} size={size === "sm" ? 16 : 18} />}
      {children}
      <span className="g-sr">{current ? "— current" : ""}</span>
    </Link>
  );
}

export function Chip({ tone, children, icon }: { tone?: "go" | "stop"; children: ReactNode; icon?: IconName }) {
  return (
    <span className={`g-chip ${tone ? `g-chip--${tone}` : ""}`.trim()}>
      {icon && <Icon name={icon} size={15} />}
      {children}
    </span>
  );
}

export function Meter({ value, label, wait }: { value: number; label: string; wait?: boolean }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <span
      className={`g-meter ${wait ? "g-meter--wait" : ""}`.trim()}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <span style={{ width: `${pct}%` }} />
    </span>
  );
}

export function Cover({ code, colour, size = 40, title }: { code: string; colour: string; size?: number; title?: string }) {
  return (
    <span
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={`g-cover ${size < 40 ? "g-cover--sm" : ""}`.trim()}
      style={{ width: size, height: Math.round(size * 1.25), background: `linear-gradient(160deg, color-mix(in oklab, ${colour} 72%, white), ${colour})` }}
    >
      {code}
    </span>
  );
}

export function Notice({
  tone,
  icon = "shield",
  title,
  children,
}: {
  tone?: "go" | "stop";
  icon?: IconName;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={`g-notice ${tone ? `g-notice--${tone}` : ""}`.trim()} role="status">
      <Icon name={icon} size={18} />
      <p className="g-notice__title">{title}</p>
      <p>{children}</p>
    </div>
  );
}

export function Switch({ checked, onChange, label, onWord, offWord }: { checked: boolean; onChange: (v: boolean) => void; label: string; onWord: string; offWord: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="g-switch" onClick={() => onChange(!checked)}>
      <span className="g-switch__track" aria-hidden />
      <span className="g-switch__word">{checked ? onWord : offWord}</span>
    </button>
  );
}

export function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; lang?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="g-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" lang={o.lang} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Choice({
  checked,
  name,
  help,
  mark,
  onSelect,
}: {
  checked: boolean;
  name: string;
  help?: string;
  mark?: ReactNode;
  onSelect: () => void;
}) {
  return (
    <button type="button" role="radio" aria-checked={checked} className="g-tile" style={{ gap: "0.25rem", cursor: "pointer" } as CSSProperties} onClick={onSelect}>
      <span style={{ display: "flex", alignItems: "center", gap: "0.75rem", width: "100%" }}>
        {mark}
        <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
          <span style={{ display: "block", fontSize: "1.125rem", fontWeight: 700 }}>{name}</span>
          {help && <span style={{ display: "block", fontSize: "0.9375rem", color: "var(--g-muted)" }}>{help}</span>}
        </span>
        <span aria-hidden style={{ visibility: checked ? "visible" : "hidden", color: "var(--g-go-ink)" }}>
          <Icon name="practice" size={20} />
        </span>
      </span>
    </button>
  );
}
