"use client";
/** One corpus record, read in full.

    The only console module allowed to carry a record's text, its provenance and
    its attribute map — which is why it lives here rather than in `corpus.tsx`:
    the list must stay digest-free, and a guard enforces that boundary.

    Two layers of safety on the way in. A#4 already redacts any attribute key
    matching `/hash/i`; `redactForDisplay` applies the same rule again before a
    value is rendered, so a server regression still cannot print a hash-shaped
    value. `safeSource` drops a source that is not an absolute `http(s)` URL, so
    a filesystem path or an internal scheme never reaches the page.

    The checksum is a *content* checksum by contract, not a credential: it is
    shown on its own under a plain label and is never sent anywhere. */

import { useCallback, useEffect, useState } from "react";
import { read, type ReadState } from "@/lib/console/reads";
import { useConsoleSession } from "@/lib/console/session-client";
import type { ProvenanceStatus } from "@/lib/console/corpus";

const REDACTED = "•••redacted•••";

export interface RecordAttribute { key: string; value: string }

export interface ConsoleRecordDetail {
  title: string;
  subtitle: string;
  language: string;
  text: string;
  textLength: number;
  status: ProvenanceStatus;
  fetchedOn: string;
  checksum: string;
  source: string;
  attributes: RecordAttribute[];
}

type Wire = Record<string, unknown>;
const obj = (value: unknown): Wire => (typeof value === "object" && value !== null ? (value as Wire) : {});
const num = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);
const str = (value: unknown): string => (typeof value === "string" ? value : "");
const bool = (value: unknown): boolean => value === true;

/** Re-applied in the browser on purpose: redaction must survive one bad layer. */
export const redactForDisplay = (key: string, value: string): string => (/hash/i.test(key) ? REDACTED : value);

/** Only an absolute web address may be shown; anything else reads "not reported". */
export const safeSource = (url: string): string => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? url : "";
  } catch {
    return "";
  }
};

const status = (provenance: Wire): ProvenanceStatus =>
  bool(provenance.isStub) ? "stub" : bool(provenance.shaValid) ? "ok" : "invalid";

const toDetail = (raw: unknown): ConsoleRecordDetail => {
  const record = obj(raw);
  const provenance = obj(record.provenance);
  return {
    title: str(record.title),
    subtitle: str(record.subtitle),
    language: str(record.language),
    text: str(record.text),
    textLength: num(record.textLength),
    status: status(provenance),
    fetchedOn: str(provenance.fetchedOn),
    checksum: str(provenance.sha256),
    source: safeSource(str(provenance.sourceUrl)),
    attributes: Object.entries(obj(record.attributes)).map(([key, value]) => ({
      key,
      value: redactForDisplay(key, str(value)),
    })),
  };
};

export function useRecord(domain: string, recordId: string) {
  const { state } = useConsoleSession();
  const elevated =
    state.status === "signed-in" && state.caller.kind === "operator" && state.caller.adminMode.active;
  const [record, setRecord] = useState<ReadState<ConsoleRecordDetail>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!elevated || !domain || !recordId) return;
    const segments = recordId.split("/").map(encodeURIComponent).join("/");
    const path = `/api/console/corpus/${encodeURIComponent(domain)}/${segments}`;
    void (async () => setRecord(await read(path, (body) => toDetail(body.record))))();
  }, [elevated, domain, recordId, attempt]);

  const reload = useCallback(() => {
    setRecord({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  return { elevated, record, reload };
}
