"use client";
/** The console's read side: two endpoints, two auth levels, one hook.

    `/api/console/monitoring` needs an operator caller; `/api/console/overview`
    needs an operator who is *elevated*, so insight is only asked for once
    `caller.adminMode.active` and is `idle` — not fetched-and-refused — when it
    is not. A#3 owns both routes; the wire shapes mirror `console/contract.ts`
    and are mapped into the views below. Every response is mapped field by
    field: nothing spreads it, serialises it, or carries a key, bearer token or
    cookie name near the DOM. */

import { useCallback, useEffect, useState } from "react";
import { useConsoleSession, type ConsoleErrorCode } from "@/lib/console/session-client";

export type ReadState<T> =
  | { status: "idle" } | { status: "loading" }
  | { status: "ready"; data: T } | { status: "error"; code: ConsoleErrorCode; message: string };

export interface ConsoleHealthView {
  status: string; version: string; uptimeSeconds: number; externalCalls: number;
  inferenceLocal: boolean; dataResidency: string; lastAuditTs: string;
  gpuPct: number; gpuAvailable: boolean; memoryUsedMb: number;
  components: { label: string; state: string }[];
}
export interface ConsoleFindingView { code: string; severity: string; title: string; count: number }
export interface ConsoleTallyView { key: string; count: number }
export interface ConsoleQualityView {
  generatedAt: string; score: number; totalRecords: number;
  totalFindings: number; totalErrors: number; totalWarnings: number;
  domains: {
    id: string; label: string; score: number; coveragePct: number; records: number; hasCorpus: boolean;
    findings: ConsoleFindingView[];
  }[];
}
export interface ConsolePipelineView {
  totalFailures: number; unparsedLines: number; stuck: number;
  byStage: ConsoleTallyView[];
  byCause: { cause: string; count: number }[];
}

export interface ConsoleEventView { id: string; domain: string; eventType: string; timestamp: string }
export interface ConsoleAccessView {
  databasePresent: boolean;
  keys: { total: number; active: number; inactive: number };
  sessions: { total: number; live: number; expired: number };
  audit: {
    total: number; errorRate: number;
    byDomain: ConsoleTallyView[]; byEventType: ConsoleTallyView[];
    recent: ConsoleEventView[];
  };
  note: string;
}
export interface ConsoleModelsView { note: string; workers: { name: string; model: string }[] }
export interface ConsoleMonitoringView { health: ConsoleHealthView; models: ConsoleModelsView }
export interface ConsoleOverviewView { quality: ConsoleQualityView; pipeline: ConsolePipelineView; access: ConsoleAccessView }

type Wire = Record<string, unknown>;
const obj = (value: unknown): Wire => (typeof value === "object" && value !== null ? (value as Wire) : {});
const list = (value: unknown): Wire[] =>
  Array.isArray(value) ? value.filter((item): item is Wire => typeof item === "object" && item !== null) : [];
const num = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);
const str = (value: unknown): string => (typeof value === "string" ? value : "");
const bool = (value: unknown): boolean => value === true;
const tally = (value: unknown): ConsoleTallyView[] =>
  Object.entries(obj(value)).map(([key, count]) => ({ key, count: num(count) }));
const findings = (value: unknown): ConsoleFindingView[] => list(value).map((finding) => ({
  code: str(finding.code), severity: str(finding.severity), title: str(finding.title), count: num(finding.count),
}));

const toHealth = (raw: unknown): ConsoleHealthView => {
  const health = obj(raw), sovereignty = obj(health.sovereignty), resources = obj(health.resources);
  return {
    status: str(health.status), version: str(health.version), uptimeSeconds: num(health.uptimeSeconds),
    externalCalls: num(sovereignty.externalCalls), inferenceLocal: bool(sovereignty.inferenceLocal),
    dataResidency: str(sovereignty.dataResidency), lastAuditTs: str(sovereignty.lastAuditTs),
    gpuPct: num(resources.gpuPct),
    gpuAvailable: bool(resources.gpuAvailable), memoryUsedMb: num(resources.memoryUsedMb),
    components: Object.entries(obj(health.components)).map(([label, state]) => ({ label, state: str(state) })),
  };
};

const toModels = (raw: unknown): ConsoleModelsView => {
  const models = obj(raw);
  return {
    note: str(models.note),
    workers: Object.entries(obj(models.workers)).map(([name, model]) => ({ name, model: str(model) })),
  };
};

const toQuality = (raw: unknown): ConsoleQualityView => {
  const quality = obj(raw);
  return {
    generatedAt: str(quality.generatedAt), score: num(quality.score), totalRecords: num(quality.totalRecords),
    totalFindings: num(quality.totalFindings), totalErrors: num(quality.totalErrors),
    totalWarnings: num(quality.totalWarnings),
    domains: list(quality.domains).map((domain) => ({
      id: str(domain.domain), label: str(domain.label) || str(domain.domain), score: num(domain.score),
      coveragePct: num(domain.coveragePct), records: num(obj(domain.stats).recordCount),
      hasCorpus: bool(domain.hasCorpus), findings: findings(domain.findings),
    })),
  };
};

const toPipeline = (raw: unknown): ConsolePipelineView => {
  const pipeline = obj(raw);
  return {
    totalFailures: num(pipeline.totalFailures), unparsedLines: num(pipeline.unparsedLines),
    stuck: Array.isArray(pipeline.stuckItems) ? pipeline.stuckItems.length : 0,
    byStage: list(pipeline.failuresByStage).map((entry) => ({ key: str(entry.stage), count: num(entry.count) })),
    byCause: list(pipeline.failuresByCause).map((entry) => ({ cause: str(entry.cause), count: num(entry.count) })),
  };
};

const toAccess = (raw: unknown): ConsoleAccessView => {
  const access = obj(raw), keys = obj(access.keys), sessions = obj(access.sessions), audit = obj(access.audit);
  return {
    databasePresent: bool(access.databasePresent),
    keys: { total: num(keys.total), active: num(keys.active), inactive: num(keys.inactive) },
    sessions: { total: num(sessions.total), live: num(sessions.live), expired: num(sessions.expired) },
    audit: {
      total: num(audit.total), errorRate: num(audit.errorRate),
      byDomain: tally(audit.byDomain), byEventType: tally(audit.byEventType),
      recent: list(audit.recent).map((event) => ({
        id: str(event.id), domain: str(event.domain), eventType: str(event.eventType), timestamp: str(event.timestamp),
      })),
    },
    note: str(access.note),
  };
};

/** One coded read. `{ok:false}` becomes that code, never a generic message. */
export async function read<T>(path: string, map: (body: Wire) => T): Promise<ReadState<T>> {
  try {
    const res = await fetch(path, { cache: "no-store" });
    const body = (await res.json().catch(() => null)) as Wire | null;
    if (!body) return { status: "error", code: "internal", message: "The console returned no answer." };
    if (body.ok !== true) {
      const error = obj(body.error), code = (typeof error.code === "string" ? error.code : "internal") as ConsoleErrorCode;
      return { status: "error", code, message: str(error.message) || "The console could not read this." };
    }
    return { status: "ready", data: map(body) };
  } catch {
    return { status: "error", code: "upstream_unavailable", message: "yazhi-api did not answer." };
  }
}

export function useConsoleReads() {
  const { state } = useConsoleSession();
  const caller = state.status === "signed-in" ? state.caller : null;
  const operator = caller?.kind === "operator";
  const elevated = caller?.kind === "operator" && caller.adminMode.active;

  const [monitoring, setMonitoring] = useState<ReadState<ConsoleMonitoringView>>({ status: "loading" });
  const [insight, setInsight] = useState<ReadState<ConsoleOverviewView>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!operator) return;
    void (async () => setMonitoring(await read("/api/console/monitoring", (body) => {
      const found = obj(body.monitoring);
      return { health: toHealth(found.health), models: toModels(found.models) };
    })))();
  }, [operator, attempt]);

  useEffect(() => {
    if (!elevated) return;
    void (async () => setInsight(await read("/api/console/overview", (body) => {
      const found = obj(body.overview);
      return { quality: toQuality(found.quality), pipeline: toPipeline(found.pipeline), access: toAccess(found.access) };
    })))();
  }, [elevated, attempt]);

  // Not elevated means "not asked for", not "failed": the panel says so.
  const reload = useCallback(() => {
    setMonitoring({ status: "loading" });
    setInsight({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  return { operator, monitoring, insight: elevated ? insight : ({ status: "idle" } as const), reload };
}
