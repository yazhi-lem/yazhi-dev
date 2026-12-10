"use client";
/** The console's shared page vocabulary: a card, a figure, a row, one refusal
    table and the state panel that draws it.

    Both `/console` and `/console/health` build pages from these, so a refusal
    reads the same on either one and the card cannot drift. Copy that belongs to
    a single page stays in that page. */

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

const WHEN = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** A contract timestamp as local time, or nothing when it will not parse. */
export function when(iso: string): string {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? "" : WHEN.format(at);
}

export function uptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return days > 0 ? `${days}d ${hours}h` : `${hours}h`;
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-console-md rounded-console-md border border-console-outline-variant bg-console-card p-console-lg">
      <h2 className="text-console-title-md font-semibold text-console-on-surface">{title}</h2>
      {children}
    </section>
  );
}

export function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-console-xs">
      <dt className="text-console-label-md text-console-on-surface-variant">{label}</dt>
      <dd className="text-console-title-lg font-semibold tabular-nums text-console-on-surface">{value}</dd>
    </div>
  );
}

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
