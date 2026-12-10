"use client";
/** `/console/corpus/[domain]/[...recordId]` — one record in full.

    The text renders in the page flow, never in a nested scroll box and never
    sliced: printing the whole string cannot split a grapheme cluster, which is
    the one thing a Tamil record must not suffer. A Tamil record carries
    `lang="ta"`, so the console's 1.75 leading applies and nothing is
    letter-spaced.

    Attributes arrive already redacted by A#4 and are re-checked on the way in
    (`redactForDisplay`), then rendered as inert text. Provenance shows the
    content checksum and, only when it is an absolute web address, the source —
    as plain text, never a link, so provenance cannot navigate the browser.

    A missing or malformed id renders the shared `not_found` state rather than a
    spinner that never resolves. */

import Link from "next/link";
import { Card, FOCUS, Figure, StatePanel, UI } from "@/components/console/console-ui";
import { tamilProps, useConsoleIntl } from "@/lib/console/intl";
import { useRecord } from "@/lib/console/record";

const COPY = {
  eyebrow: "RECORD",
  back: "Back to corpus",
  record: "Record",
  language: "Language",
  length: "Characters",
  provenance: "Provenance",
  status: "Status",
  fetched: "Fetched",
  checksum: "Content checksum",
  source: "Source",
  notReported: "Not reported",
  attributes: "Attributes",
  noAttributes: "No attributes reported.",
  text: "Record text",
  noText: "This record has no text.",
  missing: "That address has no record id in it.",
  needsElevation: "A record needs admin mode. Enter it from the rail — or from the menu on a narrow screen — then retry.",
} as const;

const PROVENANCE = { ok: "ok", stub: "stub", invalid: "invalid" } as const;

export function ConsoleRecord({ domain, recordId }: { domain: string; recordId: string }) {
  const { elevated, record, reload } = useRecord(domain, recordId);
  const intl = useConsoleIntl();
  const missing = !recordId;
  const state = missing
    ? ({ status: "error", code: "not_found", message: COPY.missing } as const)
    : record;
  const detail = state.status === "ready" ? state.data : null;

  const header = (
    <header className="flex flex-col gap-console-sm">
      <Link href="/console/corpus" className={`w-fit min-h-console-tap rounded-console px-console-sm text-console-body-sm font-semibold text-console-primary ${FOCUS}`}>
        {COPY.back}
      </Link>
      <div className="flex flex-col gap-console-xs">
        <p className="font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">{COPY.eyebrow}</p>
        <h1 {...tamilProps(detail?.language ?? "")} className="text-console-display-lg-sm font-bold text-console-on-surface">{detail ? detail.title : COPY.record}</h1>
        {detail?.subtitle ? <p {...tamilProps(detail.language)} className="max-w-prose text-console-body-md text-console-on-surface-variant">{detail.subtitle}</p> : null}
      </div>
    </header>
  );

  if (!elevated) {
    return (
      <div className="flex flex-col gap-console-lg">
        {header}
        <Card title={COPY.record}>
          <div className="flex flex-col gap-console-sm">
            <p className="text-console-body-sm text-console-on-surface-variant">{COPY.needsElevation}</p>
            <button type="button" onClick={reload} className={`w-fit min-h-console-tap rounded-console border border-console-outline px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-surface ${FOCUS}`}>{UI.retry}</button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-console-lg">
      {header}

      {detail ? (
        <>
          <Card title={COPY.record}>
            <dl className="grid grid-cols-1 gap-console-md sm:grid-cols-2">
              <Figure label={COPY.language} value={detail.language} />
              <Figure label={COPY.length} value={intl.count(detail.textLength)} />
              <Figure label={COPY.status} value={PROVENANCE[detail.status]} hint={detail.status} />
              <Figure label={COPY.fetched} value={intl.when(detail.fetchedOn) || COPY.notReported} />
            </dl>
          </Card>

          <Card title={COPY.provenance}>
            <dl className="flex flex-col gap-console-sm">
              <div className="flex flex-col gap-console-xs">
                <dt className="text-console-label-md text-console-on-surface-variant">{COPY.checksum}</dt>
                <dd className="break-all font-console-mono text-console-body-sm text-console-on-surface">{detail.checksum || COPY.notReported}</dd>
              </div>
              <div className="flex flex-col gap-console-xs border-t border-console-outline-variant pt-console-sm">
                <dt className="text-console-label-md text-console-on-surface-variant">{COPY.source}</dt>
                <dd className="break-all text-console-body-sm text-console-on-surface">{detail.source || COPY.notReported}</dd>
              </div>
            </dl>
          </Card>

          <Card title={COPY.attributes}>
            {detail.attributes.length > 0 ? (
              <dl className="flex flex-col">
                {detail.attributes.map((attribute) => (
                  <div key={attribute.key} className="flex flex-col gap-console-xs border-t border-console-outline-variant py-console-xs sm:flex-row sm:items-baseline sm:justify-between sm:gap-console-sm">
                    <dt className="truncate font-console-mono text-console-label-md text-console-on-surface-variant">{attribute.key}</dt>
                    <dd {...tamilProps(detail.language)} className="break-words text-console-body-sm text-console-on-surface">{attribute.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-console-body-sm text-console-on-surface-variant">{COPY.noAttributes}</p>
            )}
          </Card>

          <Card title={COPY.text}>
            {detail.text ? (
              <p {...tamilProps(detail.language)} className="whitespace-pre-wrap break-words text-console-body-md text-console-on-surface">
                {detail.text}
              </p>
            ) : (
              <p className="text-console-body-sm text-console-on-surface-variant">{COPY.noText}</p>
            )}
          </Card>
        </>
      ) : (
        <Card title={COPY.record}><StatePanel state={state} onRetry={reload} /></Card>
      )}
    </div>
  );
}
