"use client";
/** `/console/corpus` — one domain's summary and its records, a bounded page at
    a time.

    The domain list is not hardcoded: it comes from `quality.domains` in the
    elevated overview read, so the picker can only offer domains yazhi-api
    reports. Selecting one reads its summary and its first page; Next follows
    the server's opaque token and only appears when there is one.

    Each record is a stacked block rather than a table row: four columns do not
    survive 390 px. The preview is the server's grapheme-segmented string, Tamil
    rows are marked `lang="ta"` so the global 1.75 leading applies, and nothing
    here slices the full text or renders a digest. */

import Link from "next/link";
import { useState } from "react";
import { Card, FOCUS, Figure, StatePanel, UI, when } from "@/components/console/console-ui";
import { useCorpus } from "@/lib/console/corpus";
import { useConsoleReads } from "@/lib/console/reads";

const COUNT = new Intl.NumberFormat();
const DECIMAL = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

const COPY = {
  eyebrow: "CORPUS",
  title: "Corpus",
  lead: "Source records per domain, one bounded page at a time.",
  refresh: "Refresh",
  domain: "Domain",
  summary: "Domain quality",
  records: "Records",
  score: "Quality score",
  coverage: "Coverage",
  count: "Records",
  validated: "Validated parents",
  findings: "Findings",
  total: "records in total",
  next: "Next",
  first: "First page",
  noRecords: "No records in this domain.",
  noDomains: "No domain reported a corpus.",
  operatorOnly: "This page is for operator keys. A workspace account cannot read the corpus.",
  needsElevation: "The domain list and its records need admin mode. Enter it from the rail — or from the menu on a narrow screen — then retry.",
} as const;

const PROVENANCE = { ok: "ok", stub: "stub", invalid: "invalid" } as const;

/** A record id may contain slashes; each segment is encoded on its own. */
const recordHref = (domain: string, id: string): string =>
  `/console/corpus/${encodeURIComponent(domain)}/${id.split("/").map(encodeURIComponent).join("/")}`;

export function ConsoleCorpus() {
  const { operator, insight } = useConsoleReads();
  const domains = insight.status === "ready" ? insight.data.quality.domains : [];
  const [picked, setPicked] = useState("");
  const domain = picked || domains[0]?.id || null;
  const { summary, page, token, reload, first, next } = useCorpus(domain);

  const header = (
    <header className="flex flex-col gap-console-sm">
      <div className="flex flex-col gap-console-xs">
        <p className="font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">{COPY.eyebrow}</p>
        <h1 className="text-console-headline-lg font-bold text-console-on-surface">{COPY.title}</h1>
        <p className="max-w-prose text-console-body-md text-console-on-surface-variant">{COPY.lead}</p>
      </div>
      {operator ? (
        <button type="button" onClick={reload} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>{COPY.refresh}</button>
      ) : null}
    </header>
  );

  if (!operator) {
    return (
      <div className="flex flex-col gap-console-lg">
        {header}
        <Card title={COPY.domain}><p className="text-console-body-sm text-console-on-surface-variant">{COPY.operatorOnly}</p></Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-console-lg">
      {header}

      {insight.status === "idle" ? (
        <Card title={COPY.domain}>
          <div className="flex flex-col gap-console-sm">
            <p className="text-console-body-sm text-console-on-surface-variant">{COPY.needsElevation}</p>
            <button type="button" onClick={reload} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>{UI.retry}</button>
          </div>
        </Card>
      ) : insight.status !== "ready" ? (
        <Card title={COPY.domain}><StatePanel state={insight} onRetry={reload} /></Card>
      ) : (
        <>
          <Card title={COPY.domain}>
            {domains.length > 0 ? (
              <div role="group" aria-label={COPY.domain} className="flex flex-wrap gap-console-xs">
                {domains.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={item.id === domain}
                    onClick={() => {
                      setPicked(item.id);
                      first();
                    }}
                    className={`min-h-console-tap rounded-console px-console-md text-console-body-sm font-semibold ${FOCUS} ${
                      item.id === domain ? "bg-console-primary-container text-console-on-primary-container" : "text-console-on-surface-variant hover:bg-console-subtle"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-console-body-sm text-console-on-surface-variant">{COPY.noDomains}</p>
            )}
          </Card>

          <Card title={COPY.summary}>
            {summary.status === "ready" ? (
              <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2">
                <Figure label={COPY.score} value={DECIMAL.format(summary.data.score)} />
                <Figure label={COPY.coverage} value={`${COUNT.format(summary.data.coveragePct)}%`} />
                <Figure label={COPY.count} value={COUNT.format(summary.data.records)} />
                <Figure label={COPY.validated} value={`${COUNT.format(summary.data.validatedParents)} / ${COUNT.format(summary.data.totalParents)}`} />
                <Figure label={COPY.findings} value={COUNT.format(summary.data.findings)} />
              </dl>
            ) : <StatePanel state={summary} onRetry={reload} />}
          </Card>

          <Card title={COPY.records}>
            {page.status === "ready" ? (
              page.data.rows.length > 0 ? (
                <>
                  <ul className="flex flex-col">
                    {page.data.rows.map((row) => (
                      <li key={row.id}>
                        <Link href={recordHref(domain ?? "", row.id)} className={`flex min-h-console-tap flex-col gap-console-xs rounded-console px-console-sm py-console-sm hover:bg-console-subtle ${FOCUS}`}>
                        <p className="truncate text-console-body-sm font-semibold text-console-on-surface">{row.title}</p>
                        <p className="text-console-label-md text-console-on-surface-variant">
                          {row.language} · <span className="tabular-nums">{COUNT.format(row.textLength)}</span> · {PROVENANCE[row.provenance]} ·{" "}
                          <span className="tabular-nums">{when(row.fetchedOn)}</span>
                        </p>
                        <p lang={row.language === "ta" ? "ta" : undefined} className="line-clamp-2 text-console-body-sm text-console-on-surface-variant">{row.preview}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center gap-console-sm">
                    <p className="text-console-label-md text-console-on-surface-variant"><span className="tabular-nums">{COUNT.format(page.data.totalSize)}</span> {COPY.total}</p>
                    {page.data.nextToken ? (
                      <button type="button" onClick={() => next(page.data.nextToken)} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>
                        {COPY.next}
                      </button>
                    ) : null}
                    {token ? (
                      <button type="button" onClick={first} className={`w-fit min-h-console-tap rounded-console px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface-variant hover:bg-console-subtle ${FOCUS}`}>
                        {COPY.first}
                      </button>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-console-body-sm text-console-on-surface-variant">{COPY.noRecords}</p>
              )
            ) : <StatePanel state={page} onRetry={reload} />}
          </Card>
        </>
      )}
    </div>
  );
}
