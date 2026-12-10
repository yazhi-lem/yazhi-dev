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

import Link from "next/link";
import { Badge, Card, Figure, FOCUS, Row, StatePanel, UI, badgeTone, uptime } from "@/components/console/console-ui";
import { LogoMark } from "@/components/ui/LogoMark";
import { CONSOLE_SERVICES, SERVICE_TONES } from "@/lib/console/services";
import { useConsoleIntl } from "@/lib/console/intl";
import { useConsoleReads } from "@/lib/console/reads";

const COPY = {
  eyebrow: "OVERVIEW",
  title: "Overview",
  lead: "The sovereign stack, as yazhi-api reports it.",
  health: "Sovereign health",
  healthLink: "System health",
  auditLink: "Audit log",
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
  services: "Yazhi services",
  browseCorpus: "Browse corpus",
  systemHealth: "System health",
  recordsLink: "Records →",
  operatorOnly: "This page is for operator keys. A workspace account cannot read the sovereign stack.",
} as const;

export function ConsoleOverview() {
  const { operator, monitoring, insight, reload } = useConsoleReads();
  const intl = useConsoleIntl();
  const header = (
    <header className="flex flex-col gap-console-md rounded-console-md border border-console-banner-border bg-console-banner p-console-lg sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-console-md">
        <LogoMark size={36} tone="currentColor" className="hidden shrink-0 text-console-primary sm:block" />
        <div className="flex flex-col gap-console-xs">
          <p className="font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">{COPY.eyebrow}</p>
          <h1 className="text-console-display-lg-sm font-bold text-console-on-surface sm:text-console-display-lg">{COPY.title}</h1>
          <p className="max-w-prose text-console-body-md text-console-on-surface-variant">{COPY.lead}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-console-sm">
        <Link href="/console/corpus" className={`min-h-console-tap rounded-console-full bg-console-primary px-console-md text-console-body-sm font-semibold text-console-on-primary ${FOCUS}`}>{COPY.browseCorpus}</Link>
        <Link href="/console/health" className={`min-h-console-tap rounded-console-full border border-console-outline px-console-md text-console-body-sm font-semibold text-console-on-surface hover:bg-console-surface ${FOCUS}`}>{COPY.systemHealth}</Link>
      </div>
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

      <Card title={COPY.health} action={{ label: COPY.healthLink, href: "/console/health" }}>
        {health ? (
          <>
          <p className="flex flex-wrap items-center gap-console-sm text-console-label-md text-console-on-surface-variant">
            {COPY.status}
            <Badge tone={badgeTone(health.status)}>{health.status}</Badge>
          </p>
          <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2 lg:grid-cols-4">
            <Figure label={COPY.version} value={health.version} />
            <Figure label={COPY.uptime} value={uptime(health.uptimeSeconds)} />
            <Figure label={COPY.gpu} value={`${intl.count(health.gpuPct)}%`} />
            <Figure label={COPY.memory} value={`${intl.count(health.memoryUsedMb)} MB`} />
            <Figure label={COPY.externalCalls} value={intl.count(health.externalCalls)} />
            <Figure label={COPY.residency} value={health.dataResidency} />
            <Figure label={COPY.inference} value={health.inferenceLocal ? COPY.local : COPY.remote} />
          </dl>
          </>
        ) : <StatePanel state={monitoring} onRetry={reload} />}
      </Card>

      <Card title={COPY.insight} action={{ label: COPY.auditLink, href: "/console/audit" }}>
        {insight.status === "idle" ? (
          <div className="flex flex-col gap-console-sm">
            <p className="text-console-body-sm text-console-on-surface-variant">{COPY.needsElevation}</p>
            <button type="button" onClick={reload} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>
              {UI.retry}
            </button>
          </div>
        ) : quality && pipeline && access ? (
          <div className="flex flex-col gap-console-lg">
            <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2 lg:grid-cols-4">
              <Figure label={COPY.qualityScore} value={intl.decimal(quality.score)} />
              <Figure label={COPY.records} value={intl.count(quality.totalRecords)} />
              <Figure label={COPY.errors} value={intl.count(quality.totalErrors)} />
              <Figure label={COPY.warnings} value={intl.count(quality.totalWarnings)} />
            </dl>
            {quality.domains.length > 0 ? (
              <dl className="flex flex-col">
                {quality.domains.map((domain) => (
                  <Row key={domain.label} label={domain.label} value={`${intl.decimal(domain.score)} · ${intl.count(domain.coveragePct)}% · ${intl.count(domain.records)}`} />
                ))}
              </dl>
            ) : null}
            <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2 lg:grid-cols-4">
              <Figure label={COPY.failures} value={intl.count(pipeline.totalFailures)} />
              <Figure label={COPY.unparsed} value={intl.count(pipeline.unparsedLines)} />
              <Figure label={COPY.stuck} value={intl.count(pipeline.stuck)} />
              <Figure label={COPY.keysActive} value={`${intl.count(access.keys.active)} / ${intl.count(access.keys.total)}`} />
              <Figure label={COPY.sessionsLive} value={`${intl.count(access.sessions.live)} / ${intl.count(access.sessions.total)}`} />
              <Figure label={COPY.auditEvents} value={intl.count(access.audit.total)} />
              <Figure label={COPY.auditErrors} value={intl.percent(access.audit.errorRate)} />
            </dl>
            <p className="text-console-label-md text-console-on-surface-variant">{intl.when(quality.generatedAt)} · {access.note}</p>
          </div>
        ) : <StatePanel state={insight} onRetry={reload} />}
      </Card>

      <section aria-labelledby="console-services" className="flex flex-col gap-console-md">
        <h2 id="console-services" className="text-console-title-lg font-bold text-console-on-surface">{COPY.services}</h2>
        <ul className="grid grid-cols-1 gap-console-md sm:grid-cols-2 lg:grid-cols-4">
          {CONSOLE_SERVICES.map((service) => (
            <li key={service.id} className="min-w-0">
              <Link href={service.href} className={`flex min-h-console-tap flex-col gap-console-sm rounded-console-md border border-console-outline-variant bg-console-card p-console-md transition-colors duration-150 ease-out hover:bg-console-surface motion-reduce:transition-none ${FOCUS}`}>
                <div className="flex items-center gap-console-sm">
                  <span aria-hidden="true" className={`flex size-console-tap shrink-0 items-center justify-center rounded-console-full text-console-title-md font-bold ${SERVICE_TONES[service.accent]}`}>
                    {service.name.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-console-title-md font-bold text-console-on-surface">{service.name}</h3>
                    <p className="truncate text-console-label-md text-console-on-surface-variant">{service.tagline}</p>
                  </div>
                </div>
                <p className="text-console-body-sm text-console-on-surface-variant">{service.description}</p>
                <p className="mt-auto border-t border-console-outline-variant pt-console-sm text-console-label-lg font-semibold text-console-primary">{COPY.recordsLink}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
