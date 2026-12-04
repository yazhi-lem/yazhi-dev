/** Conversational content: the shadcn/ui Bubble composition in M3 roles.
 *
 *  A bubble is the frame. Place avatars, names, timestamps and message-level
 *  actions in `Message`, not inside the bubble.
 *
 *    <Message align="start" avatar={<MessageAvatar>கு</MessageAvatar>}>
 *      <MessageHeader name="குரு" time="09:40" />
 *      <MessageContent>
 *        <Bubble variant="secondary">
 *          <BubbleContent>…</BubbleContent>
 *        </Bubble>
 *      </MessageContent>
 *    </Message>
 */
import { createElement, type ComponentProps, type ReactNode } from "react";
import { cx } from "./cx";

export type Align = "start" | "end";

export type BubbleVariant = "default" | "secondary" | "muted" | "tinted" | "outline" | "ghost" | "destructive";

/** `BubbleGroup` groups consecutive bubbles from one sender. */
export function BubbleGroup({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("bub-bubble-group", className)} {...props} />;
}

export function Bubble({
  variant = "default",
  align = "start",
  className,
  ...props
}: ComponentProps<"div"> & { variant?: BubbleVariant; align?: Align }) {
  return <div data-variant={variant} data-align={align} className={cx("bub-bubble", className)} {...props} />;
}

/** Polymorphic content: a div by default, or a link/button bubble. */
export function BubbleContent({
  as,
  className,
  ...props
}: ComponentProps<"div"> & { as?: "div" | "p" | "span" | "a" | "button" }) {
  return createElement(as ?? "div", { className: cx("bub-bubble__content", className), ...props });
}

export function BubbleReactions({
  side = "bottom",
  align = "end",
  className,
  ...props
}: ComponentProps<"div"> & { side?: "top" | "bottom"; align?: Align }) {
  return <div data-side={side} data-align={align} className={cx("bub-bubble__reactions", className)} {...props} />;
}

/* --------------------------------------------------------------- message */

export function Message({
  align = "start",
  avatar,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { align?: Align; avatar?: ReactNode }) {
  return (
    <div data-align={align} className={cx("bub-message", className)} {...props}>
      {avatar}
      {children}
    </div>
  );
}

export function MessageGroup({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("bub-bubble-group", className)} {...props} />;
}

export function MessageAvatar({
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

export function MessageHeader({ name, time, children, className, ...props }: ComponentProps<"div"> & { name?: ReactNode; time?: ReactNode }) {
  return (
    <div className={cx("bub-message__header", className)} {...props}>
      {name && <span className="bub-message__name">{name}</span>}
      {time && <span className="bub-message__time">{time}</span>}
      {children}
    </div>
  );
}

export function MessageContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("bub-message__body", className)} {...props} />;
}

export function MessageMeta({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("bub-message__meta", className)} {...props} />;
}

/** The scrollable conversation. `role="log"` announces new turns once. */
export function Thread({ className, ...props }: ComponentProps<"div">) {
  return <div role="log" aria-live="polite" className={cx("bub-thread", className)} {...props} />;
}

export function TypingDots({ label = "…" }: { label?: string }) {
  return (
    <span className="bub-typing" role="status" aria-label={label}>
      <span /><span /><span />
    </span>
  );
}

/* -------------------------------------------------------------- composer */

export function Composer({
  value,
  onChange,
  onSubmit,
  label,
  placeholder,
  action,
  disabled,
  children,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  label: string;
  placeholder?: string;
  action?: ReactNode;
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <form
      className={cx("bub-composer", className)}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {children}
      <input
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? label}
        autoComplete="off"
        disabled={disabled}
        onKeyDown={(e) => {
          // Tamil keyboards confirm letters with Enter; never send half a word.
          if (e.key === "Enter" && !e.shiftKey && (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229)) {
            e.preventDefault();
          }
        }}
      />
      {action}
    </form>
  );
}

/* --------------------------------------------------- citation and source */

export function Citation({ active, className, ...props }: ComponentProps<"button"> & { active?: boolean }) {
  return <button type="button" aria-pressed={active} className={cx("bub-citation", className)} {...props} />;
}

export function SourceCard({
  title,
  where,
  quote,
  actions,
  current,
  className,
  ...props
}: Omit<ComponentProps<"div">, "title"> & { title?: ReactNode; where?: ReactNode; quote?: ReactNode; actions?: ReactNode; current?: boolean }) {
  return (
    <div data-on={current ? "true" : undefined} className={cx("bub-source", className)} {...props}>
      {title && <p className="bub-source__head">{title}</p>}
      {where && <p className="bub-source__where">{where}</p>}
      {quote && <p className="bub-source__quote">{quote}</p>}
      {actions}
    </div>
  );
}

/* ---------------------------------------------------------------- reader */

export function Reader({ lang, children }: { lang: string; children: ReactNode }) {
  return (
    <div className="bub-reader">
      <p className={lang === "ta" ? "bub-reader__ta" : "bub-reader__en"} lang={lang}>
        {children}
      </p>
    </div>
  );
}
