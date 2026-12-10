"use client";
/** The corpus read side: one domain's quality summary and its records, one
    bounded page at a time.

    Both routes need an operator in admin mode (A#4), so the hook only asks when
    `caller.adminMode.active`; without it the page renders the elevation note
    instead of a refused read.

    The views are a named subset of the wire record. The checksum, the source
    link, the per-record metadata map and the parent id are not carried at all —
    a list row needs a title, a language, a length, a provenance status and the
    preview the server already segmented, and nothing else. That is the
    strongest guarantee that no digest or internal link reaches the DOM.

    `preview` comes from the server, where A#4 segments with
    `Intl.Segmenter("ta")`; nothing here slices the full text. */

import { useCallback, useEffect, useState } from "react";
import { read, type ReadState } from "@/lib/console/reads";
import { useConsoleSession } from "@/lib/console/session-client";

/** Inside the server's 1–500 bound, so one click is one bounded gRPC page. */
const PAGE_SIZE = 50;

export type ProvenanceStatus = "ok" | "stub" | "invalid";

export interface ConsoleDomainSummary {
  label: string;
  score: number;
  coveragePct: number;
  records: number;
  validatedParents: number;
  totalParents: number;
  findings: number;
  hasCorpus: boolean;
}

export interface ConsoleRecordRow {
  id: string;
  title: string;
  subtitle: string;
  language: string;
  preview: string;
  textLength: number;
  provenance: ProvenanceStatus;
  fetchedOn: string;
}

export interface ConsoleRecordsPage {
  rows: ConsoleRecordRow[];
  nextToken: string;
  totalSize: number;
}

type Wire = Record<string, unknown>;
const obj = (value: unknown): Wire => (typeof value === "object" && value !== null ? (value as Wire) : {});
const list = (value: unknown): Wire[] =>
  Array.isArray(value) ? value.filter((item): item is Wire => typeof item === "object" && item !== null) : [];
const num = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);
const str = (value: unknown): string => (typeof value === "string" ? value : "");
const bool = (value: unknown): boolean => value === true;

/** Derived from two flags the server already decided, never from a digest. */
const status = (raw: unknown): ProvenanceStatus => {
  const provenance = obj(raw);
  return bool(provenance.isStub) ? "stub" : bool(provenance.shaValid) ? "ok" : "invalid";
};

const toSummary = (raw: unknown): ConsoleDomainSummary => {
  const domain = obj(raw);
  return {
    label: str(domain.label) || str(domain.domain),
    score: num(domain.score),
    coveragePct: num(domain.coveragePct),
    records: num(obj(domain.stats).recordCount),
    validatedParents: num(domain.validatedParents),
    totalParents: num(domain.totalParents),
    findings: list(domain.findings).length,
    hasCorpus: bool(domain.hasCorpus),
  };
};

const toRow = (raw: unknown): ConsoleRecordRow => {
  const record = obj(raw);
  return {
    id: str(record.recordId),
    title: str(record.title),
    subtitle: str(record.subtitle),
    language: str(record.language),
    preview: str(record.preview),
    textLength: num(record.textLength),
    provenance: status(record.provenance),
    fetchedOn: str(obj(record.provenance).fetchedOn),
  };
};

const toPage = (raw: unknown): ConsoleRecordsPage => {
  const page = obj(raw);
  return {
    rows: list(page.records).map(toRow),
    nextToken: str(page.nextPageToken),
    totalSize: num(page.totalSize),
  };
};

export function useCorpus(domain: string | null) {
  const { state } = useConsoleSession();
  const elevated =
    state.status === "signed-in" && state.caller.kind === "operator" && state.caller.adminMode.active;

  const [summary, setSummary] = useState<ReadState<ConsoleDomainSummary>>({ status: "loading" });
  const [page, setPage] = useState<ReadState<ConsoleRecordsPage>>({ status: "loading" });
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!domain || !elevated) return;
    void (async () => {
      setSummary(await read(`/api/console/domains/${encodeURIComponent(domain)}`, (body) => toSummary(body.domain)));
      const query = new URLSearchParams({ domain, pageSize: String(PAGE_SIZE) });
      if (token) query.set("pageToken", token);
      setPage(await read(`/api/console/corpus?${query}`, (body) => toPage(body.page)));
    })();
  }, [domain, token, elevated, attempt]);

  const reload = useCallback(() => {
    setSummary({ status: "loading" });
    setPage({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  // The next page is whatever opaque token the server handed back.
  return { elevated, summary, page, token, reload, first: () => setToken(""), next: setToken };
}
