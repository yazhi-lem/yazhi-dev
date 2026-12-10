"use client";
/** `/console/health` — the live state of the sovereign stack.

    Read-only by design: `GET /api/console/monitoring` needs an operator and
    nothing else, so there is no elevation branch here, and there is no control
    that starts, stops or probes a gateway. Refresh re-reads; that is the whole
    interaction. The reference screen's daemon-start prose, its shell command
    block and its connection address describe a local development machine, not
    a deployed console, and that address is not in our contract — so none of it
    is reconstructed here.

    Every value comes from a mapped field. Nothing is defaulted to a plausible
    percentage or an invented version. */

import { Badge, Card, Figure, FOCUS, Row, StatePanel, badgeTone, uptime } from "@/components/console/console-ui";
import { useConsoleIntl } from "@/lib/console/intl";
import { useConsoleReads } from "@/lib/console/reads";

const COPY = {
  eyebrow: "SYSTEM",
  title: "System health",
  lead: "Live state from yazhi-api. Nothing here starts, stops or probes a service.",
  status: "Status",
  corpusLink: "Corpus",
  version: "Version",
  uptime: "Uptime",
  gpu: "GPU",
  memory: "Memory",
  available: "available",
  unavailable: "none",
  notReported: "Not reported",
  noComponents: "No component state reported.",
  sovereignty: "Sovereignty",
  externalCalls: "External calls",
  inference: "Inference",
  local: "Local",
  remote: "Not local",
  residency: "Data residency",
  lastAudit: "Last audit",
  components: "Components",
  models: "Models",
  refresh: "Refresh",
  operatorOnly: "This page is for operator keys. A workspace account cannot read the sovereign stack.",
} as const;

export function ConsoleHealth() {
  const { operator, monitoring, reload } = useConsoleReads();
  const intl = useConsoleIntl();
  const header = (
    <header className="flex flex-col gap-console-sm">
      <div className="flex flex-col gap-console-xs">
        <p className="font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">{COPY.eyebrow}</p>
        <h1 className="text-console-display-lg-sm font-bold text-console-on-surface sm:text-console-display-lg">{COPY.title}</h1>
        <p className="max-w-prose text-console-body-md text-console-on-surface-variant">{COPY.lead}</p>
      </div>
      {operator ? (
        <button type="button" onClick={reload} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>
          {COPY.refresh}
        </button>
      ) : null}
    </header>
  );

  if (!operator) {
    return (
      <div className="flex flex-col gap-console-lg">
        {header}
        <Card title={COPY.status}><p className="text-console-body-sm text-console-on-surface-variant">{COPY.operatorOnly}</p></Card>
      </div>
    );
  }

  const ready = monitoring.status === "ready" ? monitoring.data : null;
  const health = ready ? ready.health : null;
  const models = ready ? ready.models : null;

  return (
    <div className="flex flex-col gap-console-lg">
      {header}

      <Card title={COPY.status} action={{ label: COPY.corpusLink, href: "/console/corpus" }}>
        {health ? (
          <>
          <p className="flex flex-wrap items-center gap-console-sm text-console-label-md text-console-on-surface-variant">
            {COPY.status}
            <Badge tone={badgeTone(health.status)}>{health.status}</Badge>
          </p>
          <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2 lg:grid-cols-4">
            <Figure label={COPY.version} value={health.version} />
            <Figure label={COPY.uptime} value={uptime(health.uptimeSeconds)} />
            <Figure label={COPY.memory} value={`${intl.count(health.memoryUsedMb)} MB`} />
            <Figure label={COPY.gpu} value={`${intl.count(health.gpuPct)}% · ${health.gpuAvailable ? COPY.available : COPY.unavailable}`} />
          </dl>
          </>
        ) : <StatePanel state={monitoring} onRetry={reload} />}
      </Card>

      <Card title={COPY.sovereignty}>
        {health ? (
          <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2 lg:grid-cols-4">
            <Figure label={COPY.externalCalls} value={intl.count(health.externalCalls)} />
            <Figure label={COPY.inference} value={health.inferenceLocal ? COPY.local : COPY.remote} />
            <Figure label={COPY.residency} value={health.dataResidency} />
            <Figure label={COPY.lastAudit} value={intl.when(health.lastAuditTs) || COPY.notReported} />
          </dl>
        ) : <StatePanel state={monitoring} onRetry={reload} />}
      </Card>

      <Card title={COPY.components}>
        {health ? (
          health.components.length > 0 ? (
            <dl className="flex flex-col">
              {health.components.map((component) => <Row key={component.label} label={component.label} value={component.state} />)}
            </dl>
          ) : (
            <p className="text-console-body-sm text-console-on-surface-variant">{COPY.noComponents}</p>
          )
        ) : <StatePanel state={monitoring} onRetry={reload} />}
      </Card>

      <Card title={COPY.models}>
        {models ? (
          <>
            {models.workers.length > 0 ? (
              <dl className="flex flex-col">
                {models.workers.map((worker) => <Row key={worker.name} label={worker.name} value={worker.model} />)}
              </dl>
            ) : null}
            {models.note ? <p className="text-console-label-md text-console-on-surface-variant">{models.note}</p> : null}
          </>
        ) : <StatePanel state={monitoring} onRetry={reload} />}
      </Card>
    </div>
  );
}
