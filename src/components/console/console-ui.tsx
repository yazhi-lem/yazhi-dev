"use client";
/** The console's shared page vocabulary: a card, a figure, a row, one refusal
    table and the state panel that draws it.

    Both `/console` and `/console/health` build pages from these, so a refusal
    reads the same on either one and the card cannot drift. Copy that belongs to
    a single page stays in that page. */

import Link from "next/link";
import type { ReactNode } from "react";
import type { ReadState } from "@/lib/console/reads";

export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-primary";

export const UI = { loading: "Reading…", retry: "Retry", signInAgain: "Sign in again" };

/** Every refusal keeps its own words; one friendly message for all of them is
    how a backend failure gets hidden. */
export const REFUSALS: Record<string, string> = {
  not_elevated: "Admin mode has expired. Enter it from the rail, then retry.",
  forbidden: "This page is for operator keys. A workspace account cannot read it.",
  unauthenticated: "Your session ended before the read.",
  not_found: "That record is not here. It may have been removed, or the address is off.",
  not_configured: "This deployment has no yazhi-api connected.",
  upstream_unavailable: "yazhi-api did not answer.",
};

export function uptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return days > 0 ? `${days}d ${hours}h` : `${hours}h`;
}

/** `action` is a real route the card links on to — never a placeholder. */
export function Card({ title, children, action }: {
  title?: string;
  children: ReactNode;
  action?: { label: string; href: string };
}) {
  return (
    <section className="flex flex-col gap-console-md rounded-console-md border border-console-outline-variant bg-console-card p-console-lg">
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-console-sm">
          <h2 className="text-console-title-lg font-bold text-console-on-surface">{title}</h2>
          {action ? (
            <Link href={action.href} className={`min-h-console-tap rounded-console text-console-label-lg font-semibold text-console-primary hover:text-console-on-primary-container ${FOCUS}`}>
              {action.label} →
            </Link>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** A metric. `hint` carries the unit or qualifier the figure needs. */
export function Figure({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-console-xs">
      <dt className="text-console-label-md text-console-on-surface-variant">{label}</dt>
      <dd className="text-console-headline-md font-bold tabular-nums text-console-on-surface">
        {value}
        {hint ? <span className="ml-console-xs text-console-label-md font-semibold text-console-on-surface-variant">{hint}</span> : null}
      </dd>
    </div>
  );
}

export type BadgeTone = "ok" | "warn" | "risk" | "info" | "neutral";

/** Tints come from the existing container pairs; the word is always rendered,
    so a state is never carried by colour alone. */
const TONE: Record<BadgeTone, string> = {
  ok: "bg-console-success-container text-console-on-success-container",
  warn: "bg-console-warning-container text-console-on-warning-container",
  risk: "bg-console-error-container text-console-on-error-container",
  info: "bg-console-blue-container text-console-on-blue-container",
  neutral: "bg-console-subtle text-console-on-subtle",
};

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-console-full px-console-sm py-console-xs text-console-label-md font-semibold ${TONE[tone]}`}>
      {children}
    </span>
  );
}

/** A contract status word into a tone. Unknown words stay neutral and visible. */
export const badgeTone = (value: string): BadgeTone => {
  const key = value.trim().toLowerCase();
  if (["ok", "healthy", "active", "local"].includes(key)) return "ok";
  if (["degraded", "stub", "warn", "warning", "medium"].includes(key)) return "warn";
  if (["invalid", "error", "high", "critical"].includes(key)) return "risk";
  if (["info", "low", "remote"].includes(key)) return "info";
  return "neutral";
};

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-console-sm border-t border-console-outline-variant py-console-xs">
      <dt className="truncate text-console-body-sm text-console-on-surface-variant">{label}</dt>
      <dd className="shrink-0 tabular-nums text-console-body-sm text-console-on-surface">{value}</dd>
    </div>
  );
}

/** Loading and failure for one read. `unauthenticated` offers the way back. */
export function StatePanel({ state, onRetry }: { state: ReadState<unknown>; onRetry: () => void }) {
  if (state.status !== "error") return <p className="text-console-body-sm text-console-on-surface-variant">{UI.loading}</p>;
  return (
    <div role="alert" className="flex flex-col gap-console-sm">
      <p className="text-console-body-sm text-console-on-surface-variant">{REFUSALS[state.code] ?? state.message}</p>
      {state.code === "unauthenticated" ? (
        <a href="/console/login" onClick={onRetry} className={`w-fit min-h-console-tap rounded-console bg-console-primary px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-primary ${FOCUS}`}>
          {UI.signInAgain}
        </a>
      ) : (
        <button type="button" onClick={onRetry} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>
          {UI.retry}
        </button>
      )}
    </div>
  );
}
