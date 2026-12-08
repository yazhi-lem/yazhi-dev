/** Pure wire -> contract normalisation for the insight read endpoints.
    Missing nested fields default; a missing top-level object fails closed. */

import type {
  ConsoleAccess, ConsoleCorpusRecord, ConsoleCorpusStats, ConsoleDomainQuality, ConsoleFacet,
  ConsoleFailureCause, ConsoleFinding, ConsoleModels, ConsolePipeline, ConsolePipelineFailure,
  ConsoleProvenance, ConsoleQuality, ConsoleRecordQuery, ConsoleRecordsPage, ConsoleStageCount,
  ConsoleValidation,
} from "./contract";
import { ConsoleError } from "./error";

const rec = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => { const n = typeof v === "number" ? v : Number(v); return Number.isFinite(n) ? n : 0; };
const bool = (v: unknown) => v === true;
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const list = <T>(v: unknown, f: (x: unknown) => T): T[] => (Array.isArray(v) ? v.map(f) : []);
const mapNum = (v: unknown): Record<string, number> => {
  if (!rec(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, x] of Object.entries(v)) out[k] = num(x);
  return out;
};
const mapStr = (v: unknown): Record<string, string> => {
  if (!rec(v)) return {};
  const out: Record<string, string> = {};
  for (const [k, x] of Object.entries(v)) out[k] = str(x);
  return out;
};
const top = (raw: unknown, name: string): Record<string, unknown> => {
  if (!rec(raw)) throw new ConsoleError(502, "internal", `yazhi-api returned no ${name}.`);
  return raw;
};

const finding = (raw: unknown): ConsoleFinding => {
  const r = rec(raw) ? raw : {};
  return { code: str(r.code), severity: str(r.severity), domain: str(r.domain), title: str(r.title), detail: str(r.detail), count: num(r.count), examples: strs(r.examples) };
};
const validation = (raw: unknown): ConsoleValidation => {
  const r = rec(raw) ? raw : {};
  return { recordId: str(r.record_id), kind: str(r.kind), status: str(r.status), reportDate: str(r.report_date), path: str(r.path), sectionCount: num(r.section_count), charCount: num(r.char_count), errorCount: num(r.error_count), warningCount: num(r.warning_count), nfcViolations: num(r.nfc_violations), parseError: str(r.parse_error) };
};
const facet = (raw: unknown): ConsoleFacet => {
  const r = rec(raw) ? raw : {};
  return { field: str(r.field), values: list(r.values, (v) => { const x = rec(v) ? v : {}; return { value: str(x.value), count: num(x.count) }; }) };
};
const stats = (raw: unknown): ConsoleCorpusStats => {
  const r = rec(raw) ? raw : {};
  return { domain: str(r.domain), recordCount: num(r.record_count), parentCount: num(r.parent_count), totalChars: num(r.total_chars), byLanguage: mapNum(r.by_language), facets: list(r.facets, facet), unreadableFiles: strs(r.unreadable_files) };
};
export const domainQuality = (raw: unknown): ConsoleDomainQuality => {
  const r = rec(raw) ? raw : {};
  return { domain: str(r.domain), label: str(r.label), hasCorpus: bool(r.has_corpus), hasRetriever: bool(r.has_retriever), model: str(r.model), score: num(r.score), stats: stats(r.stats), validatedParents: num(r.validated_parents), totalParents: num(r.total_parents), coveragePct: num(r.coverage_pct), findings: list(r.findings, finding), reports: list(r.reports, validation) };
};

export function toQuality(raw: unknown): ConsoleQuality {
  const r = top(raw, "quality overview");
  return { generatedAt: str(r.generated_at), domains: list(r.domains, domainQuality), score: num(r.score), totalRecords: num(r.total_records), totalFindings: num(r.total_findings), totalErrors: num(r.total_errors), totalWarnings: num(r.total_warnings) };
}

const stage = (raw: unknown): ConsoleStageCount => {
  const r = rec(raw) ? raw : {};
  return { stage: str(r.stage), count: num(r.count) };
};
const cause = (raw: unknown): ConsoleFailureCause => {
  const r = rec(raw) ? raw : {};
  return { cause: str(r.cause), count: num(r.count), stages: strs(r.stages), examples: strs(r.examples) };
};
const failure = (raw: unknown): ConsolePipelineFailure => {
  const r = rec(raw) ? raw : {};
  return { timestamp: str(r.timestamp), itemId: str(r.item_id), stage: str(r.stage), reason: str(r.reason), source: str(r.source) };
};

export function toPipeline(raw: unknown): ConsolePipeline {
  const r = top(raw, "pipeline health");
  return { totalFailures: num(r.total_failures), unparsedLines: num(r.unparsed_lines), failuresByStage: list(r.failures_by_stage, stage), failuresByCause: list(r.failures_by_cause, cause), recentFailures: list(r.recent_failures, failure), processingStates: list(r.processing_states, stage), stuckItems: strs(r.stuck_items) };
}

export function toAccess(raw: unknown): ConsoleAccess {
  const r = top(raw, "access insight");
  const keys = rec(r.keys) ? r.keys : {};
  const sessions = rec(r.sessions) ? r.sessions : {};
  const audit = rec(r.audit) ? r.audit : {};
  return {
    databasePresent: bool(r.database_present),
    keys: { total: num(keys.total), active: num(keys.active), inactive: num(keys.inactive), byDomain: mapNum(keys.by_domain), byRole: mapNum(keys.by_role), oldestActiveDays: num(keys.oldest_active_days) },
    sessions: { total: num(sessions.total), live: num(sessions.live), expired: num(sessions.expired), byDomain: mapNum(sessions.by_domain), byIsolation: mapNum(sessions.by_isolation) },
    audit: { total: num(audit.total), byDomain: mapNum(audit.by_domain), byEventType: mapNum(audit.by_event_type), errorRate: num(audit.error_rate), recent: list(audit.recent, (e) => { const x = rec(e) ? e : {}; return { id: str(x.id), domain: str(x.domain), eventType: str(x.event_type), timestamp: str(x.timestamp) }; }) },
    note: str(r.note),
  };
}

export function toModels(raw: unknown): ConsoleModels {
  const r = top(raw, "models");
  return { workers: mapStr(r.workers), note: str(r.note) };
}

export function toDomainQuality(raw: unknown): ConsoleDomainQuality {
  return domainQuality(top(raw, "domain quality"));
}
const provenance = (raw: unknown): ConsoleProvenance => {
  const r = rec(raw) ? raw : {};
  return { sourceUrl: str(r.source_url), fetchedOn: str(r.fetched_on), sha256: str(r.sha256), isStub: bool(r.is_stub), shaValid: bool(r.sha_valid) };
};
const REDACTED = "•••redacted•••";
/** `key_hash` is a credential; `hashtag` and `sha256` are not. Match a whole
    `hash` segment only, and keep non-string values readable instead of "" . */
const HASH_KEY = /(^|[_-])hash([_-]|$)/i;
export function redactAttributes(raw: unknown): Record<string, string> {
  if (!rec(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    out[k] = HASH_KEY.test(k) ? REDACTED : typeof v === "string" ? v : String(v);
  }
  return out;
}
const segmenter = new Intl.Segmenter("ta", { granularity: "grapheme" });
export const graphemePreview = (text: string, max: number): string => {
  if (!text) return "";
  const out: string[] = [];
  for (const { segment } of segmenter.segment(text)) {
    if (out.length >= max) break;
    out.push(segment);
  }
  return out.join("");
};
export function toRecord(raw: unknown): ConsoleCorpusRecord {
  const r = top(raw, "corpus record");
  const text = str(r.text);
  // The preview is always re-cut from `text`: an upstream preview is cut by
  // code unit, which can split an akshara, so trusting it defeats the point.
  const preview = text ? graphemePreview(text, 240) : str(r.preview);
  return { domain: str(r.domain), recordId: str(r.record_id), parentId: str(r.parent_id), title: str(r.title), subtitle: str(r.subtitle), language: str(r.language), text, preview, textLength: num(r.text_length), provenance: provenance(r.provenance), attributes: redactAttributes(r.attributes) };
}
export function toRecords(raw: unknown): ConsoleRecordsPage {
  const r = top(raw, "corpus records");
  return { records: list(r.records, toRecord), nextPageToken: str(r.next_page_token), totalSize: num(r.total_size), facets: list(r.facets, facet) };
}
export function parseRecordsQuery(params: URLSearchParams): ConsoleRecordQuery {
  const domain = (params.get("domain") ?? "").trim();
  if (!domain) throw new ConsoleError(400, "invalid_argument", "domain is required.");
  const query = (params.get("query") ?? "").trim();
  if (query.length > 200) throw new ConsoleError(400, "invalid_argument", "query must be 200 characters or fewer.");
  const provenance = (params.get("provenance") ?? "").trim();
  if (provenance && !["ok", "stub", "invalid_sha"].includes(provenance)) throw new ConsoleError(400, "invalid_argument", "provenance must be ok, stub or invalid_sha.");
  const facetField = (params.get("facetField") ?? "").trim();
  const facetValue = (params.get("facetValue") ?? "").trim();
  if (Boolean(facetField) !== Boolean(facetValue)) throw new ConsoleError(400, "invalid_argument", "facetField and facetValue must be given together.");
  const rawSize = params.get("pageSize");
  const pageSize = rawSize === null ? undefined : Number(rawSize);
  if (pageSize !== undefined && (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 500)) throw new ConsoleError(400, "invalid_argument", "pageSize must be an integer from 1 to 500.");
  const pageToken = (params.get("pageToken") ?? "").trim();
  return { domain, ...(query ? { query } : {}), ...(provenance ? { provenance: provenance as ConsoleRecordQuery["provenance"] } : {}), ...(facetField ? { facetField, facetValue } : {}), ...(pageSize ? { pageSize } : {}), ...(pageToken ? { pageToken } : {}) };
}
