"use client";
/** The domain pieces the three demo workspaces share, built on
    @yazhi/bubble/ui. They replace the old Bubble components 1:1 (same props
    where the screens already pass them) so the app logic is untouched. */
import { useId, useState, type ReactNode } from "react";
import {
  Button,
  Card,
  Chip,
  Citation,
  Composer as BubbleComposer,
  SectionHead,
  SourceCard as BubbleSourceCard,
  TypingDots as BubbleTypingDots,
} from "@yazhi/bubble/ui";
import type { CartLine, Product, Source, Tone, UiLang, UploadItem } from "./types";
import "./app.css";

export { Segmented } from "@yazhi/bubble/ui";
export type { CartLine, Product, Source, Tone, UiLang, UploadItem };
export const TypingDots = BubbleTypingDots;

const pick = (b: { ta: string; en: string; te?: string }, lang: UiLang) => (lang === "te" ? (b.te ?? b.en) : b[lang]);

const TONE: Record<Tone, "go" | "stop" | undefined> = {
  ok: "go",
  risk: "stop",
  warn: undefined,
  info: undefined,
  accent: undefined,
  neutral: undefined,
};

/* --------------------------------------------------------------- panel */

export function Panel({ eyebrow, title, actions, children }: { eyebrow?: ReactNode; title: ReactNode; actions?: ReactNode; children: ReactNode; accentEdge?: boolean }) {
  return (
    <Card>
      <SectionHead kicker={typeof eyebrow === "string" ? eyebrow : undefined} title={title} action={actions} />
      {children}
    </Card>
  );
}

export function Pill({ tone, title, children }: { tone?: Tone; title?: string; children: ReactNode }) {
  return (
    <Chip tone={tone ? TONE[tone] : undefined} title={title}>
      {children}
    </Chip>
  );
}

const SAMPLE = { ta: "மாதிரித் தரவு", en: "Sample data", te: "నమూనా డేటా" } as const;

/** The standard sample-data notice, in the language on screen. */
export function SampleTag({ lang = "ta" }: { lang?: UiLang }) {
  return <Chip title={pick(SAMPLE, lang)}>{pick(SAMPLE, lang)}</Chip>;
}

export function PageChip({ book, page, active, verified = true, onOpen }: { book: string; page: string; active?: boolean; verified?: boolean; onOpen?: () => void }) {
  const label = `${book}, ${page}${verified ? "" : " (not verified)"}`;
  return (
    <Citation active={active} onClick={onOpen} title={label} aria-label={label}>
      <span aria-hidden>{verified ? "✓" : "?"}</span>
      {page}
    </Citation>
  );
}

export function SourceCard({ n, source, footer }: { n: number; source: Source; footer?: ReactNode }) {
  return (
    <BubbleSourceCard
      title={
        <>
          <span style={{ color: "var(--md-sys-color-primary)", fontFamily: "var(--font-mono)", fontSize: "0.6875rem" }}>[{n}]</span>{" "}
          {source.title}
          {source.verified ? " ✓" : ""}
        </>
      }
      where={source.locator}
      quote={source.excerpt}
      actions={footer}
    />
  );
}

const HANDOFF = { ta: "எனக்குத் தெரியவில்லை", en: "I don't know", te: "నాకు తెలియదు" } as const;

export function HandoffCard({
  title,
  reason,
  ticket,
  who,
  lang = "ta",
  children,
}: {
  title?: ReactNode;
  reason: ReactNode;
  ticket?: string;
  who?: string;
  lang?: UiLang;
  children?: ReactNode;
}) {
  return (
    <div role="note" className="app-handoff">
      <div className="app-handoff__head">
        <p className="app-handoff__title">{title ?? pick(HANDOFF, lang)}</p>
        {ticket && <span className="app-handoff__ticket">{ticket}</span>}
      </div>
      <p style={{ margin: 0 }}>{reason}</p>
      {who && <p style={{ margin: 0, opacity: 0.85 }}>{who}</p>}
      {children && <div>{children}</div>}
    </div>
  );
}

const DISCLAIMER = {
  ta: "இது சட்டத் தகவல், ஆலோசனை அல்ல.",
  en: "This is legal information, not advice.",
  te: "ఇది చట్ట సమాచారం, సలహా కాదు.",
};

export function Disclaimer({ lang = "en" }: { lang?: UiLang }) {
  return (
    <div role="note" className="app-note">
      <strong aria-hidden>i</strong>
      <span>{pick(DISCLAIMER, lang)}</span>
    </div>
  );
}

/* ------------------------------------------------------------- actions */

const GATE = {
  needsHuman: { ta: "ஒரு மனிதர் உறுதி செய்ய வேண்டும்", en: "A person must confirm", te: "ఒక వ్యక్తి నిర్ధారించాలి" },
  affects: { ta: "தாக்கம்", en: "Affects", te: "ప్రభావం" },
  rollback: { ta: "திரும்பப் பெற", en: "Rollback", te: "వెనక్కి" },
  confirm: { ta: "உறுதி செய்", en: "Confirm", te: "నిర్ధారించు" },
  cancel: { ta: "வேண்டாம்", en: "Cancel", te: "వద్దు" },
  confirmed: { ta: "உறுதி செய்யப்பட்டது.", en: "Confirmed.", te: "నిర్ధారించబడింది." },
  declined: { ta: "ரத்து செய்யப்பட்டது.", en: "Cancelled.", te: "రద్దు చేయబడింది." },
};

export function ConfirmGate({
  action,
  impact,
  rollback,
  onConfirm,
  onDecline,
  lang = "en",
}: {
  action: string;
  impact: string;
  rollback: string;
  onConfirm?: () => void;
  onDecline?: () => void;
  lang?: UiLang;
}) {
  const [state, setState] = useState<"pending" | "confirmed" | "declined">("pending");
  return (
    <div className={`app-gate app-gate--${state}`}>
      <p className="bub-label" style={{ color: "inherit" }}>
        {pick(GATE.needsHuman, lang)}
      </p>
      <p className="app-gate__action">{action}</p>
      <dl className="app-gate__facts">
        <dt>{pick(GATE.affects, lang)}</dt>
        <dd>{impact}</dd>
        <dt>{pick(GATE.rollback, lang)}</dt>
        <dd>{rollback}</dd>
      </dl>
      {state === "pending" ? (
        <div className="bub-inline">
          <Button
            tone="go"
            size="sm"
            onClick={() => {
              setState("confirmed");
              onConfirm?.();
            }}
          >
            {pick(GATE.confirm, lang)}
          </Button>
          <Button
            tone="soft"
            size="sm"
            onClick={() => {
              setState("declined");
              onDecline?.();
            }}
          >
            {pick(GATE.cancel, lang)}
          </Button>
        </div>
      ) : (
        <p style={{ margin: 0 }}>{state === "confirmed" ? pick(GATE.confirmed, lang) : pick(GATE.declined, lang)}</p>
      )}
    </div>
  );
}

const SEND = { ta: "அனுப்பு", en: "Send", te: "పంపు" };

export function Composer({ onSend, placeholder, lang = "en" }: { onSend: (text: string) => void; placeholder?: string; lang?: UiLang }) {
  const [value, setValue] = useState("");
  return (
    <BubbleComposer
      value={value}
      onChange={setValue}
      onSubmit={() => {
        const text = value.trim();
        if (!text) return;
        setValue("");
        onSend(text);
      }}
      label={placeholder ?? pick(SEND, lang)}
      placeholder={placeholder}
      action={
        <Button tone="go" type="submit" disabled={!value.trim()}>
          {pick(SEND, lang)}
        </Button>
      }
    />
  );
}

/* -------------------------------------------------------------- upload */

const UPLOAD = {
  queued: { ta: "காத்திருக்கிறது", en: "Queued", te: "వరుసలో" },
  reading: { ta: "படிக்கிறது", en: "Reading", te: "చదువుతోంది" },
  ready: { ta: "தயார்", en: "Ready", te: "సిద్ధం" },
  rejected: { ta: "மறுக்கப்பட்டது", en: "Rejected", te: "తిరస్కరించబడింది" },
};

export function UploadCard({
  title,
  hint,
  accept,
  items = [],
  onFiles,
  consent,
  labels = {},
}: {
  title: ReactNode;
  hint?: ReactNode;
  accept?: string;
  items?: UploadItem[];
  onFiles: (files: File[]) => void;
  consent?: ReactNode;
  labels?: { choose?: string; tickFirst?: string };
}) {
  const id = useId();
  const [agreed, setAgreed] = useState(!consent);
  const [over, setOver] = useState(false);
  const take = (list: FileList | null) => {
    if (!list || !agreed) return;
    onFiles(Array.from(list));
  };
  const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} KB`;
  return (
    <div className="app-upload">
      {consent && (
        <label className="bub-check">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>{consent}</span>
        </label>
      )}
      <div
        className={`app-drop ${over ? "app-drop--over" : ""}`.trim()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files);
        }}
      >
        <p className="app-drop__title">{title}</p>
        {hint && <p className="bub-foot">{hint}</p>}
        <input id={id} type="file" multiple accept={accept} aria-label={labels.choose ?? "Choose files"} hidden disabled={!agreed} onChange={(e) => take(e.target.files)} />
        {agreed ? (
          <label htmlFor={id} className="bub-btn bub-btn--go bub-btn--sm">
            {labels.choose ?? "Choose files"}
          </label>
        ) : (
          <p className="bub-foot">{labels.tickFirst ?? "Tick the box above to choose files"}</p>
        )}
      </div>
      {items.length > 0 && (
        <ul className="app-files">
          {items.map((it) => (
            <li key={it.id}>
              <span className="app-files__name">{it.name}</span>
              <span style={{ display: "flex", alignItems: "center", gap: "0.5rem", flex: "none" }}>
                {kb(it.size)}
                <Chip tone={it.status === "ready" ? "go" : it.status === "rejected" ? "stop" : undefined}>{it.note ?? pick(UPLOAD[it.status], "en")}</Chip>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- commerce */

const rupees = (n: number) => (n > 0 ? `₹${n.toLocaleString("en-IN")}` : "₹ —");
const STOCK = {
  in: { ta: "இருப்பில்", en: "In stock", te: "నిల్వలో" },
  low: { ta: "குறைவு", en: "Low", te: "తక్కువ" },
  out: { ta: "இல்லை", en: "Out", te: "అయిపోయింది" },
};
const ADD = { ta: "சேர்", en: "Add", te: "జోడించు" };

export function ProductCard({ product, onAdd, lang = "en" }: { product: Product; onAdd?: () => void; lang?: UiLang }) {
  return (
    <div className="app-product">
      <div className="app-product__text">
        <p className="app-product__name">{product.name}</p>
        <p className="bub-foot">
          {product.unit} · {rupees(product.price)}
        </p>
      </div>
      <Chip tone={product.stock === "in" ? "go" : product.stock === "out" ? "stop" : undefined}>{pick(STOCK[product.stock], lang)}</Chip>
      <Button size="sm" tone="soft" disabled={product.stock === "out"} onClick={onAdd}>
        {pick(ADD, lang)}
      </Button>
    </div>
  );
}

const CART = {
  order: { ta: "ஆர்டர்", en: "Order", te: "ఆర్డర్" },
  nothing: { ta: "எதுவும் சேர்க்கப்படவில்லை.", en: "Nothing added yet.", te: "ఇంకా ఏమీ జోడించలేదు." },
  total: { ta: "மொத்தம்", en: "Total", te: "మొత్తం" },
  intent: {
    ta: "பணம் யாழி வழியாகச் செல்லாது — கடை தன் வழக்கப்படி வசூலிக்கும்.",
    en: "No money moves through Yazhi — the shop collects payment its usual way.",
    te: "యాజి ద్వారా డబ్బు వెళ్ళదు — దుకాణం తన సాధారణ విధానంలో వసూలు చేస్తుంది.",
  },
  remove: { ta: "நீக்கு", en: "Remove", te: "తొలగించు" },
};

export function PaymentIntentCard({ lines, onRemove, lang = "en" }: { lines: CartLine[]; onRemove?: (id: string) => void; lang?: UiLang }) {
  const total = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  return (
    <div className="app-cart">
      <p className="bub-label">{pick(CART.order, lang)}</p>
      {lines.length === 0 ? (
        <p className="bub-foot">{pick(CART.nothing, lang)}</p>
      ) : (
        <ul>
          {lines.map((l) => (
            <li key={l.product.id}>
              <span>
                {l.qty} × {l.product.name}
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                {rupees(l.product.price * l.qty)}
                {onRemove && (
                  <button type="button" className="app-cart__x" onClick={() => onRemove(l.product.id)} aria-label={`${pick(CART.remove, lang)} ${l.product.name}`}>
                    ✕
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="app-cart__total">
        <span>{pick(CART.total, lang)}</span>
        <span>{rupees(total)}</span>
      </div>
      <p className="app-cart__note">{pick(CART.intent, lang)}</p>
    </div>
  );
}

/* -------------------------------------------------------------- stepper */

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="app-steps">
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "now" : "next";
        return (
          <li key={`${s}-${i}`} aria-current={state === "now" ? "step" : undefined}>
            <span className={`app-steps__mark ${state === "done" ? "app-steps__mark--done" : state === "now" ? "app-steps__mark--now" : ""}`.trim()}>
              {state === "done" ? "✓" : i + 1}
            </span>
            <span className={state === "next" ? "bub-muted" : undefined}>{s}</span>
            {i < steps.length - 1 && <span aria-hidden className="app-steps__line" />}
          </li>
        );
      })}
    </ol>
  );
}
