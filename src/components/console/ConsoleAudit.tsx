"use client";
/** `/console/audit` — recent activity and the findings behind the roll-ups.

    One read, the elevated `/api/console/overview`: it already carries access
    (audit totals, tallies and the recent events), quality findings per domain
    and pipeline failures by stage and cause. `/api/console/insight/{view}`
    would need three calls for the same page, so it is not used here.

    Not built, because nothing serves them: paging, search, date or category
    filters, a downloadable export, and an actor column — the audit payload
    carries no actor. The event `id` is a React key and never printed, and the
    upstream fields that name an item, a reason, a source or a digest are not
    mapped at all.

    Without admin mode the page says so and points at the elevation control in
    the rail and the drawer — one control, one live region. */

import { Card, Figure, FOCUS, Row, StatePanel, UI, when } from "@/components/console/console-ui";
import { useConsoleReads } from "@/lib/console/reads";

const COUNT = new Intl.NumberFormat();
const PERCENT = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 0 });

const COPY = {
  eyebrow: "AUDIT",
  title: "Audit & insight",
  lead: "Recent activity, and the findings behind the overview's roll-ups.",
  refresh: "Refresh",
  operatorOnly: "This page is for operator keys. A workspace account cannot read the audit trail.",
  needsElevation: "Recent activity and findings need admin mode. Enter it from the rail — or from the menu on a narrow screen — then retry.",
  recent: "Recent activity",
  recentNote: "The most recent events, as yazhi-api reports them. Paging and filters are not available yet.",
  noEvents: "No recent events reported.",
  totals: "Audit totals",
  events: "Events",
  errorRate: "Error rate",
  byDomain: "Events by domain",
  byEventType: "Events by type",
  quality: "Quality findings",
  noFindings: "No findings reported.",
  pipeline: "Pipeline failures",
  failures: "Failures",
  unparsed: "Unparsed lines",
  byStage: "Failures by stage",
  byCause: "Failures by cause",
} as const;

export function ConsoleAudit() {
  const { operator, insight, reload } = useConsoleReads();
  const header = (
    <header className="flex flex-col gap-console-sm">
      <div className="flex flex-col gap-console-xs">
        <p className="font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">{COPY.eyebrow}</p>
        <h1 className="text-console-headline-lg font-bold text-console-on-surface">{COPY.title}</h1>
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
        <Card title={COPY.recent}><p className="text-console-body-sm text-console-on-surface-variant">{COPY.operatorOnly}</p></Card>
      </div>
    );
  }

  const access = insight.status === "ready" ? insight.data.access : null;
  const quality = insight.status === "ready" ? insight.data.quality : null;
  const pipeline = insight.status === "ready" ? insight.data.pipeline : null;
  const audit = access ? access.audit : null;

  return (
    <div className="flex flex-col gap-console-lg">
      {header}

      <Card title={COPY.recent}>
        {audit ? (
          audit.recent.length > 0 ? (
            <>
              <ul className="flex flex-col">
                {audit.recent.map((event) => (
                  <li key={event.id} className="flex flex-col gap-console-xs border-t border-console-outline-variant py-console-sm sm:flex-row sm:items-baseline sm:justify-between">
                    <span className="text-console-body-sm font-semibold text-console-on-surface">{event.eventType}</span>
                    <span className="text-console-label-md text-console-on-surface-variant">
                      {event.domain} · <span className="tabular-nums">{when(event.timestamp)}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-console-label-md text-console-on-surface-variant">{COPY.recentNote}</p>
            </>
          ) : (
            <p className="text-console-body-sm text-console-on-surface-variant">{COPY.noEvents}</p>
          )
        ) : insight.status === "idle" ? (
          <div className="flex flex-col gap-console-sm">
            <p className="text-console-body-sm text-console-on-surface-variant">{COPY.needsElevation}</p>
            <button type="button" onClick={reload} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>
              {UI.retry}
            </button>
          </div>
        ) : <StatePanel state={insight} onRetry={reload} />}
      </Card>

      {audit ? (
        <Card title={COPY.totals}>
          <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2">
            <Figure label={COPY.events} value={COUNT.format(audit.total)} />
            <Figure label={COPY.errorRate} value={PERCENT.format(audit.errorRate)} />
          </dl>
          {audit.byDomain.length > 0 ? (
            <>
              <h3 className="text-console-label-lg font-semibold text-console-on-surface-variant">{COPY.byDomain}</h3>
              <dl className="flex flex-col">
                {audit.byDomain.map((entry) => <Row key={entry.key} label={entry.key} value={COUNT.format(entry.count)} />)}
              </dl>
            </>
          ) : null}
          {audit.byEventType.length > 0 ? (
            <>
              <h3 className="text-console-label-lg font-semibold text-console-on-surface-variant">{COPY.byEventType}</h3>
              <dl className="flex flex-col">
                {audit.byEventType.map((entry) => <Row key={entry.key} label={entry.key} value={COUNT.format(entry.count)} />)}
              </dl>
            </>
          ) : null}
        </Card>
      ) : null}

      {quality ? (
        <Card title={COPY.quality}>
          {quality.domains.some((domain) => domain.findings.length > 0) ? (
            <div className="flex flex-col gap-console-md">
              {quality.domains.filter((domain) => domain.findings.length > 0).map((domain) => (
                <div key={domain.label} className="flex flex-col gap-console-xs">
                  <h3 className="text-console-label-lg font-semibold text-console-on-surface">{domain.label}</h3>
                  <dl className="flex flex-col">
                    {domain.findings.map((finding) => (
                      <Row key={`${domain.label}-${finding.code}`} label={`${finding.severity} · ${finding.code}`} value={`${finding.title} · ${COUNT.format(finding.count)}`} />
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-console-body-sm text-console-on-surface-variant">{COPY.noFindings}</p>
          )}
        </Card>
      ) : null}

      {pipeline ? (
        <Card title={COPY.pipeline}>
          <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2">
            <Figure label={COPY.failures} value={COUNT.format(pipeline.totalFailures)} />
            <Figure label={COPY.unparsed} value={COUNT.format(pipeline.unparsedLines)} />
          </dl>
          {pipeline.byStage.length > 0 ? (
            <>
              <h3 className="text-console-label-lg font-semibold text-console-on-surface-variant">{COPY.byStage}</h3>
              <dl className="flex flex-col">
                {pipeline.byStage.map((entry) => <Row key={entry.key} label={entry.key} value={COUNT.format(entry.count)} />)}
              </dl>
            </>
          ) : null}
          {pipeline.byCause.length > 0 ? (
            <>
              <h3 className="text-console-label-lg font-semibold text-console-on-surface-variant">{COPY.byCause}</h3>
              <dl className="flex flex-col">
                {pipeline.byCause.map((entry) => <Row key={entry.cause} label={entry.cause} value={COUNT.format(entry.count)} />)}
              </dl>
            </>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
