"use client";
/** Guru's own words around the shared Bubble UI.

    Every part below is `@yazhi/bubble/ui` re-exported with Guru's names and
    its line-icon set, so a screen cannot drift from the shell's design. The
    only things in this file that are Guru's are the app icon glyph, the
    counter words (`many`, `WORDS`) and the icon-name → icon mapping. */
import type { ReactNode } from "react";
import { Icon, type IconName } from "@yazhi/workspace";
import type { Bi } from "@yazhi/workspace/types";
import {
  AppIcon as BubbleAppIcon,
  Button as BubbleButton,
  Card as BubbleCard,
  Chip as BubbleChip,
  Choice as BubbleChoice,
  Cover as BubbleCover,
  LinkButton as BubbleLinkButton,
  Meter as BubbleMeter,
  Notice as BubbleNotice,
  SectionHead,
  Seg as BubbleSeg,
  Switch as BubbleSwitch,
} from "@yazhi/bubble/ui";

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

export function AppIcon({ size = 48 }: { size?: number }) {
  return <BubbleAppIcon glyph="குரு" label="குரு" size={size} />;
}

export function Card({
  children,
  tone,
  className = "",
  as: As = "section",
  labelledBy,
  flat,
  outline,
}: {
  children: ReactNode;
  tone?: "tint";
  className?: string;
  as?: "section" | "div" | "article" | "aside";
  labelledBy?: string;
  flat?: boolean;
  outline?: boolean;
}) {
  return (
    <BubbleCard tone={tone} className={className} as={As} labelledBy={labelledBy} flat={flat} outline={outline}>
      {children}
    </BubbleCard>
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
  return <SectionHead icon={icon && <Icon name={icon} size={16} />} kicker={kicker} title={title} sub={sub} id={id} action={action} />;
}

type BtnTone = "go" | "soft" | "stop";

export function Btn({
  tone = "soft",
  size,
  icon,
  children,
  className = "",
  block,
  ...rest
}: {
  tone?: BtnTone;
  size?: "sm";
  icon?: IconName;
  children: ReactNode;
  className?: string;
  block?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <BubbleButton tone={tone} size={size === "sm" ? "sm" : "md"} icon={icon && <Icon name={icon} size={size === "sm" ? 16 : 18} />} className={className} block={block} {...rest}>
      {children}
    </BubbleButton>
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
    <BubbleLinkButton
      href={href}
      Link={Link}
      tone={tone}
      size={size === "sm" ? "sm" : "md"}
      icon={icon && <Icon name={icon} size={size === "sm" ? 16 : 18} />}
      className={className}
      current={current}
    >
      {children}
    </BubbleLinkButton>
  );
}

export function Chip({ tone, children, icon }: { tone?: "go" | "stop"; children: ReactNode; icon?: IconName }) {
  return <BubbleChip tone={tone} icon={icon && <Icon name={icon} size={15} />}>{children}</BubbleChip>;
}

export const Meter = BubbleMeter;
export const Cover = BubbleCover;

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
    <BubbleNotice tone={tone} icon={<Icon name={icon} size={18} />} title={title}>
      {children}
    </BubbleNotice>
  );
}

export const Switch = BubbleSwitch;
export const Seg = BubbleSeg;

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
  return <BubbleChoice checked={checked} name={name} help={help} mark={mark} onSelect={onSelect} />;
}

/* The rest of the shared set, under the same single import path. */
export {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
  Message,
  MessageAvatar,
  MessageContent,
  MessageGroup,
  MessageHeader,
  MessageMeta,
  Thread,
  TypingDots,
  Composer,
  Citation,
  SourceCard,
  Reader,
  Option,
  Stat,
  IconBubble,
  List,
  Grid,
  Row,
  Tile,
  Field,
  Input,
  Textarea,
  EmptyState,
} from "@yazhi/bubble/ui";
