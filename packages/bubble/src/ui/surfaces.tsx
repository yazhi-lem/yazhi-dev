/** Surfaces: the card, the section head, the row, the tile and the
    identity marks. Screens compose these; they never draw their own colour. */
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { cx } from "./cx";

export function Stack({ tight, className, ...props }: ComponentProps<"div"> & { tight?: boolean }) {
  return <div className={cx("bub-stack", tight && "bub-stack--tight", className)} {...props} />;
}

export function Inline({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("bub-inline", className)} {...props} />;
}

export function Split({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("bub-split", className)} {...props} />;
}

export function Card({
  children,
  tone,
  outline,
  flat,
  className,
  as: As = "section",
  labelledBy,
}: {
  children: ReactNode;
  tone?: "tint";
  outline?: boolean;
  flat?: boolean;
  className?: string;
  as?: "section" | "div" | "article" | "aside";
  labelledBy?: string;
}) {
  return (
    <As
      className={cx("bub-card", tone === "tint" && "bub-card--tint", outline && "bub-card--outline", flat && "bub-card--flat", className)}
      aria-labelledby={labelledBy}
    >
      {children}
    </As>
  );
}

export function SectionHead({
  icon,
  kicker,
  title,
  sub,
  id,
  action,
  className,
}: {
  icon?: ReactNode;
  kicker?: string;
  title: ReactNode;
  sub?: ReactNode;
  id?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("bub-section", className)}>
      <div className={action ? "bub-section__row" : undefined}>
        <div className="bub-section">
          {kicker && (
            <p className="bub-section__kicker">
              {icon}
              {kicker}
            </p>
          )}
          <h2 className="bub-section__title" id={id}>
            {title}
          </h2>
        </div>
        {action}
      </div>
      {sub && <p className="bub-section__sub">{sub}</p>}
    </div>
  );
}

/** Short alias — the Guru screens read `Sec`. */
export const Sec = SectionHead;

export function List({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={cx("bub-list", className)} {...props} />;
}

export function Grid({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={cx("bub-grid", className)} {...props} />;
}

export function Row({
  title,
  meta,
  leading,
  children,
  className,
}: {
  title?: ReactNode;
  meta?: ReactNode;
  leading?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <li className={cx("bub-row", className)}>
      {leading}
      {(title || meta) && (
        <div className="bub-row__text">
          {title && <p className="bub-row__title">{title}</p>}
          {meta && <p className="bub-row__meta">{meta}</p>}
        </div>
      )}
      {children}
    </li>
  );
}

export function Tile({
  children,
  className,
  add,
  ...props
}: ComponentProps<"button"> & { add?: boolean }) {
  return (
    <button type="button" className={cx("bub-tile", add && "bub-tile--add", className)} {...props}>
      {children}
    </button>
  );
}

export function Cover({ code, colour, size = 40, title }: { code: string; colour: string; size?: number; title?: string }) {
  return (
    <span
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={cx("bub-cover", size < 40 && "bub-cover--sm")}
      style={{
        width: size,
        height: Math.round(size * 1.25),
        background: `linear-gradient(160deg, color-mix(in oklab, ${colour} 72%, white), ${colour})`,
      }}
    >
      {code}
    </span>
  );
}

export function AppIcon({ glyph, label, size = 48, className }: { glyph: string; label: string; size?: number; className?: string }) {
  return (
    <span
      className={cx("bub-appicon", className)}
      role="img"
      aria-label={label}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.34) } as CSSProperties}
    >
      {glyph}
    </span>
  );
}

export function Avatar({
  children,
  size = "md",
  className,
  ...props
}: ComponentProps<"span"> & { size?: "sm" | "md" | "lg" }) {
  return (
    <span aria-hidden className={cx("bub-avatar", size !== "md" && `bub-avatar--${size}`, className)} {...props}>
      {children}
    </span>
  );
}

export function IconBubble({ tone, size, children, className }: { tone?: "go" | "stop"; size?: "sm"; children: ReactNode; className?: string }) {
  return <span className={cx("bub-iconbubble", size === "sm" && "bub-iconbubble--sm", tone && `bub-iconbubble--${tone}`, className)}>{children}</span>;
}

export function EmptyState({ className, ...props }: ComponentProps<"p">) {
  return <p className={cx("bub-empty", className)} {...props} />;
}

export function Notice({
  tone,
  icon,
  title,
  children,
}: {
  tone?: "go" | "stop";
  icon?: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={cx("bub-notice", tone && `bub-notice--${tone}`)} role="status">
      {icon && <span className="bub-notice__icon">{icon}</span>}
      <p className="bub-notice__title">{title}</p>
      <p>{children}</p>
    </div>
  );
}
