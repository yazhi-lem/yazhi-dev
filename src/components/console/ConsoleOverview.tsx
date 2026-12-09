"use client";
/** `/console` — the overview, drawn only from what yazhi-api reports.

    Two auth levels (see `reads.tsx`): health needs an operator; quality,
    pipeline and access need an operator in admin mode. When admin mode is off
    the insight half is not fetched and says so, pointing at the elevation
    control that already lives in the rail and the drawer — one control, one
    live region.

    No figure is invented. A number is rendered only from a typed field of a
    successful read; a failed read renders its own state, per code. There is no
    request count, rupee balance, key-count card or chart, because no route
    serves them yet.

    Copy sits in one map so a Tamil pass is mechanical, numbers and dates go
    through Intl (a Tamil locale formats the same code correctly), metrics are
    tabular, and nothing is letter-spaced. */

import type { ReactNode } from "react";
import { useConsoleReads, type ReadState } from "@/lib/console/reads";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-primary";
const COUNT = new Intl.NumberFormat();
const DECIMAL = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const PERCENT = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 0 });
const WHEN = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const COPY = {
  eyebrow: "OVERVIEW",
  title: "Overview",
  lead: "The sovereign stack, as yazhi-api reports it.",
  health: "Sovereign health",
  insight: "Insight",
  status: "Status", version: "Version",
  uptime: "Uptime", gpu: "GPU",
  memory: "Memory", externalCalls: "External calls",
  residency: "Data residency", inference: "Inference",
  local: "Local",
  remote: "Not local",
  qualityScore: "Quality score", records: "Records",
  errors: "Errors", warnings: "Warnings",
  failures: "Pipeline failures", unparsed: "Unparsed lines",
  stuck: "Stuck items", keysActive: "Active keys",
  sessionsLive: "Live sessions", auditEvents: "Audit events",
  auditErrors: "Audit error rate",
  loading: "Reading…",
  needsElevation: "Quality, pipeline and access need admin mode. Enter it from the rail — or from the menu on a narrow screen — then retry.",
  operatorOnly: "This page is for operator keys. A workspace account cannot read the sovereign stack.",
  retry: "Retry",
  signInAgain: "Sign in again",
  refusals: {
    not_elevated: "Admin mode has expired. Enter it from the rail, then retry.",
    forbidden: "This page is for operator keys. A workspace account cannot read it.",
    unauthenticated: "Your session ended before the read.",
    not_configured: "This deployment has no yazhi-api connected.",
    upstream_unavailable: "yazhi-api did not answer.",
  } as Record<string, string>,
} as const;

function uptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return days > 0 ? `${days}d ${hours}h` : `${hours}h`;
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-console-md rounded-console-md border border-console-outline-variant bg-console-card p-console-lg">
      <h2 className="text-console-title-md font-semibold text-console-on-surface">{title}</h2>
      {children}
    </section>
  );
}
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-console-xs">
      <dt className="text-console-label-md text-console-on-surface-variant">{label}</dt>
      <dd className="text-console-title-lg font-semibold tabular-nums text-console-on-surface">{value}</dd>
    </div>
  );
}
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-console-sm border-t border-console-outline-variant py-console-xs">
      <dt className="truncate text-console-body-sm text-console-on-surface-variant">{label}</dt>
      <dd className="shrink-0 tabular-nums text-console-body-sm text-console-on-surface">{value}</dd>
    </div>
  );
}
/** Loading and failure for one read. `unauthenticated` offers the way back. */
function StatePanel({ state, onRetry }: { state: ReadState<unknown>; onRetry: () => void }) {
  if (state.status !== "error") return <p className="text-console-body-sm text-console-on-surface-variant">{COPY.loading}</p>;
  return (
    <div role="alert" className="flex flex-col gap-console-sm">
      <p className="text-console-body-sm text-console-on-surface-variant">{COPY.refusals[state.code] ?? state.message}</p>
      {state.code === "unauthenticated" ? (
        <a href="/console/login" onClick={onRetry} className={`w-fit min-h-console-tap rounded-console bg-console-primary px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-primary ${FOCUS}`}>
          {COPY.signInAgain}
        </a>
      ) : (
        <button type="button" onClick={onRetry} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>
          {COPY.retry}
        </button>
      )}
    </div>
  );
}
export function ConsoleOverview() {
  const { operator, monitoring, insight, reload } = useConsoleReads();
  const header = (
    <header className="flex flex-col gap-console-xs">
      <p className="font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">{COPY.eyebrow}</p>
      <h1 className="text-console-headline-lg font-bold text-console-on-surface">{COPY.title}</h1>
      <p className="max-w-prose text-console-body-md text-console-on-surface-variant">{COPY.lead}</p>
    </header>
  );

  if (!operator) {
    return (
      <div className="flex flex-col gap-console-lg">
        {header}
        <Card title={COPY.health}><p className="text-console-body-sm text-console-on-surface-variant">{COPY.operatorOnly}</p></Card>
      </div>
    );
  }

  const health = monitoring.status === "ready" ? monitoring.data.health : null;
  const quality = insight.status === "ready" ? insight.data.quality : null;
  const pipeline = insight.status === "ready" ? insight.data.pipeline : null;
  const access = insight.status === "ready" ? insight.data.access : null;

  return (
    <div className="flex flex-col gap-console-lg">
      {header}

      <Card title={COPY.health}>
        {health ? (
          <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2">
            <Figure label={COPY.status} value={health.status} />
            <Figure label={COPY.version} value={health.version} />
            <Figure label={COPY.uptime} value={uptime(health.uptimeSeconds)} />
            <Figure label={COPY.gpu} value={`${COUNT.format(health.gpuPct)}%`} />
            <Figure label={COPY.memory} value={`${COUNT.format(health.memoryUsedMb)} MB`} />
            <Figure label={COPY.externalCalls} value={COUNT.format(health.externalCalls)} />
            <Figure label={COPY.residency} value={health.dataResidency} />
            <Figure label={COPY.inference} value={health.inferenceLocal ? COPY.local : COPY.remote} />
          </dl>
        ) : <StatePanel state={monitoring} onRetry={reload} />}
      </Card>

      <Card title={COPY.insight}>
        {insight.status === "idle" ? (
          <div className="flex flex-col gap-console-sm">
            <p className="text-console-body-sm text-console-on-surface-variant">{COPY.needsElevation}</p>
            <button type="button" onClick={reload} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>
              {COPY.retry}
            </button>
          </div>
        ) : quality && pipeline && access ? (
          <div className="flex flex-col gap-console-lg">
            <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2">
              <Figure label={COPY.qualityScore} value={DECIMAL.format(quality.score)} />
              <Figure label={COPY.records} value={COUNT.format(quality.totalRecords)} />
              <Figure label={COPY.errors} value={COUNT.format(quality.totalErrors)} />
              <Figure label={COPY.warnings} value={COUNT.format(quality.totalWarnings)} />
            </dl>
            {quality.domains.length > 0 ? (
              <dl className="flex flex-col">
                {quality.domains.map((domain) => (
                  <Row key={domain.label} label={domain.label} value={`${DECIMAL.format(domain.score)} · ${COUNT.format(domain.coveragePct)}% · ${COUNT.format(domain.records)}`} />
                ))}
              </dl>
            ) : null}
            <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2">
              <Figure label={COPY.failures} value={COUNT.format(pipeline.totalFailures)} />
              <Figure label={COPY.unparsed} value={COUNT.format(pipeline.unparsedLines)} />
              <Figure label={COPY.stuck} value={COUNT.format(pipeline.stuck)} />
              <Figure label={COPY.keysActive} value={`${COUNT.format(access.keys.active)} / ${COUNT.format(access.keys.total)}`} />
              <Figure label={COPY.sessionsLive} value={`${COUNT.format(access.sessions.live)} / ${COUNT.format(access.sessions.total)}`} />
              <Figure label={COPY.auditEvents} value={COUNT.format(access.audit.total)} />
              <Figure label={COPY.auditErrors} value={PERCENT.format(access.audit.errorRate)} />
            </dl>
            <p className="text-console-label-md text-console-on-surface-variant">{WHEN.format(new Date(quality.generatedAt))} · {access.note}</p>
          </div>
        ) : <StatePanel state={insight} onRetry={reload} />}
      </Card>
    </div>
  );
}
