/** The controls every Bubble screen shares. One button family, one chip,
    one switch, one field. Nothing here picks its own colour: each draws a
    role from the M3 tokens in ui.css. */
import type { ComponentProps, ReactNode } from "react";
import { cx } from "./cx";

export type Tone = "go" | "soft" | "stop" | "tonal" | "text";
export type Size = "sm" | "md" | "lg";

/* --------------------------------------------------------------- button */

export function Button({
  tone = "soft",
  size = "md",
  icon,
  block,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { tone?: Tone; size?: Size; icon?: ReactNode; block?: boolean }) {
  return (
    <button
      type="button"
      className={cx("bub-btn", `bub-btn--${tone}`, size !== "md" && `bub-btn--${size}`, block && "bub-btn--block", className)}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

/** The same button as a link. `Link` is the host router's link. */
export function LinkButton({
  href,
  tone = "soft",
  size = "md",
  icon,
  block,
  current,
  className,
  children,
  Link,
}: {
  href: string;
  tone?: Tone;
  size?: Size;
  icon?: ReactNode;
  block?: boolean;
  current?: boolean;
  className?: string;
  children: ReactNode;
  Link: (p: { href: string; className?: string; children: ReactNode; "aria-current"?: "page" }) => ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cx("bub-btn", `bub-btn--${tone}`, size !== "md" && `bub-btn--${size}`, block && "bub-btn--block", className)}
    >
      {icon}
      {children}
      <span className="bub-sr">{current ? "— current" : ""}</span>
    </Link>
  );
}

export function IconButton({
  label,
  size = "md",
  tone = "text",
  className,
  children,
  ...props
}: ComponentProps<"button"> & { label: string; size?: "sm" | "md"; tone?: Tone }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx("bub-btn", `bub-btn--${tone}`, "bub-btn--icon", size === "sm" && "bub-btn--sm", className)}
      {...props}
    >
      {children}
    </button>
  );
}

/* ----------------------------------------------------------------- chip */

export function Chip({ tone, icon, className, children, ...props }: ComponentProps<"span"> & { tone?: "go" | "stop"; icon?: ReactNode }) {
  return (
    <span className={cx("bub-chip", tone && `bub-chip--${tone}`, className)} {...props}>
      {icon}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------ segmented */

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; lang?: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cx("bub-seg", className)} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" lang={o.lang} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** M3 segmented button. Alias of `Segmented` for readers of the M3 guide. */
export const Seg = Segmented;

/* --------------------------------------------------------------- switch */

export function Switch({
  checked,
  onChange,
  label,
  onWord,
  offWord,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  onWord: string;
  offWord: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="bub-switch" onClick={() => onChange(!checked)}>
      <span className="bub-switch__track" aria-hidden />
      <span className="bub-switch__word">{checked ? onWord : offWord}</span>
    </button>
  );
}

/* ---------------------------------------------------------------- field */

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: ReactNode }) {
  return (
    <div className="bub-field">
      <label className="bub-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="bub-foot">{hint}</p>}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx("bub-input", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx("bub-select", className)} {...props} />;
}

export function Checkbox({ label, className, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className={cx("bub-check", className)}>
      <input type="checkbox" aria-label={label} {...props} />
      <span>{label}</span>
    </label>
  );
}

export function Dialog({
  open,
  label,
  onClose,
  side = "end",
  head,
  foot,
  children,
  panelRef,
}: {
  open: boolean;
  label: string;
  onClose: () => void;
  side?: "end" | "center";
  head?: ReactNode;
  foot?: ReactNode;
  children: ReactNode;
  panelRef?: React.Ref<HTMLDivElement>;
}) {
  if (!open) return null;
  return (
    <div className="bub-dialog">
      <button type="button" tabIndex={-1} aria-hidden className="bub-dialog__scrim" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={cx("bub-dialog__panel", `bub-dialog__panel--${side}`)}>
        {head && <div className="bub-dialog__head">{head}</div>}
        <div className="bub-dialog__body">{children}</div>
        {foot && <div className="bub-dialog__foot">{foot}</div>}
      </div>
    </div>
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx("bub-textarea", className)} {...props} />;
}

/* ------------------------------------------------------- choice, option */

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
    <button type="button" role="radio" aria-checked={checked} className="bub-tile" onClick={onSelect}>
      <span style={{ display: "flex", alignItems: "center", gap: "0.75rem", width: "100%" }}>
        {mark}
        <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
          <span className="bub-tile__title">{name}</span>
          {help && <span className="bub-tile__meta">{help}</span>}
        </span>
        <span aria-hidden style={{ visibility: checked ? "visible" : "hidden", color: "var(--md-sys-color-primary)" }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.5 12.5l5 5 10-11" />
          </svg>
        </span>
      </span>
    </button>
  );
}

export function Option({
  state,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { state?: "right" | "wrong" }) {
  return (
    <button type="button" role="radio" aria-checked={false} className={cx("bub-option", state && `bub-option--${state}`, className)} {...props}>
      {children}
    </button>
  );
}

export function Stat({ value, sub, label }: { value: ReactNode; sub?: ReactNode; label?: string }) {
  return (
    <span className="bub-stat" role="img" aria-label={label}>
      <span className="bub-stat__n">{value}</span>
      {sub && <span className="bub-stat__sub">{sub}</span>}
    </span>
  );
}

/* ---------------------------------------------------------------- meter */

export function Meter({ value, label, wait }: { value: number; label: string; wait?: boolean }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <span className={cx("bub-meter", wait && "bub-meter--wait")} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <span style={{ width: `${pct}%` }} />
    </span>
  );
}
