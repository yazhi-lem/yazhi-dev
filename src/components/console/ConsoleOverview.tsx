"use client";
/** `/console` — the overview, drawn only from what yazhi-api reports.

    Two auth levels (see `reads.tsx`): health needs an operator; quality,
    pipeline and access need an operator in admin mode. When admin mode is off
    the insight half is not fetched and says so, pointing at the elevation
    control that already lives in the rail and the drawer — one control, one
    live region. The health and models detail is `/console/health`.

    No figure is invented. A number is rendered only from a typed field of a
    successful read; a failed read renders its own state, per code. There is no
    request count, rupee balance, key-count card or chart, because no route
    serves them yet.

    Copy sits in one map so a Tamil pass is mechanical, numbers and dates go
    through Intl, metrics are tabular, and nothing is letter-spaced. */

import { Card, Figure, FOCUS, Row, StatePanel, UI, when, uptime } from "@/components/console/console-ui";
import { useConsoleReads } from "@/lib/console/reads";

const COUNT = new Intl.NumberFormat();
const DECIMAL = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const PERCENT = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 0 });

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
  local: "Local", remote: "Not local",
  qualityScore: "Quality score", records: "Records",
  errors: "Errors", warnings: "Warnings",
  failures: "Pipeline failures", unparsed: "Unparsed lines",
  stuck: "Stuck items", keysActive: "Active keys",
  sessionsLive: "Live sessions", auditEvents: "Audit events",
  auditErrors: "Audit error rate",
  needsElevation: "Quality, pipeline and access need admin mode. Enter it from the rail — or from the menu on a narrow screen — then retry.",
  operatorOnly: "This page is for operator keys. A workspace account cannot read the sovereign stack.",
} as const;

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
              {UI.retry}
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
            <p className="text-console-label-md text-console-on-surface-variant">{when(quality.generatedAt)} · {access.note}</p>
          </div>
        ) : <StatePanel state={insight} onRetry={reload} />}
      </Card>
    </div>
  );
}
