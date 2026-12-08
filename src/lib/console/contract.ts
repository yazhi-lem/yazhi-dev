/** The Console's typed contract. A leaf: imports nothing, so a route, test or
    future client can name it without reaching a server module. gRPC today; a
    JSON `httpPort` can implement `ConsolePort` later. */

export type ConsoleErrorCode =
  | "not_configured"
  | "upstream_unavailable"
  | "unauthenticated"
  | "forbidden"
  | "cross_site"
  | "not_elevated"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "invalid_argument"
  | "internal";

export interface ConsoleErrorBody {
  code: ConsoleErrorCode;
  message: string;
  hint?: string;
}
export interface ConsoleSovereignty {
  externalCalls: number;
  inferenceLocal: boolean;
  dataResidency: string;
  lastAuditTs: string;
}
export interface ConsoleResources {
  gpuPct: number;
  gpuAvailable: boolean;
  memoryUsedMb: number;
}
/** What the public health route may say. No host, no resource pressure:
    polling `/health` must not let anyone size up the box. */
export interface ConsolePublicHealth {
  status: "ok" | "degraded";
  version: string;
  uptimeSeconds: number;
  components: ConsoleComponents;
}
export interface ConsoleComponents {
  rag: string;
  memory: string;
  orchestrator: string;
  auth: string;
}
export interface ConsoleHealth {
  status: "ok" | "degraded";
  version: string;
  uptimeSeconds: number;
  sovereignty: ConsoleSovereignty;
  resources: ConsoleResources;
  components: ConsoleComponents;
}
export interface ConsoleFinding { code: string; severity: string; domain: string; title: string; detail: string; count: number; examples: string[]; }
export interface ConsoleValidation {
  recordId: string; kind: string; status: string; reportDate: string; path: string;
  sectionCount: number; charCount: number; errorCount: number; warningCount: number;
  nfcViolations: number; parseError: string;
}
export interface ConsoleFacet { field: string; values: { value: string; count: number }[]; }
export interface ConsoleCorpusStats {
  domain: string; recordCount: number; parentCount: number; totalChars: number;
  byLanguage: Record<string, number>; facets: ConsoleFacet[]; unreadableFiles: string[];
}
export interface ConsoleDomainQuality {
  domain: string; label: string; hasCorpus: boolean; hasRetriever: boolean; model: string;
  score: number; stats: ConsoleCorpusStats; validatedParents: number; totalParents: number;
  coveragePct: number; findings: ConsoleFinding[]; reports: ConsoleValidation[];
}
export interface ConsoleQuality {
  generatedAt: string; domains: ConsoleDomainQuality[]; score: number;
  totalRecords: number; totalFindings: number; totalErrors: number; totalWarnings: number;
}
export interface ConsoleStageCount { stage: string; count: number; }
export interface ConsoleFailureCause { cause: string; count: number; stages: string[]; examples: string[]; }
export interface ConsolePipelineFailure { timestamp: string; itemId: string; stage: string; reason: string; source: string; }
export interface ConsolePipeline {
  totalFailures: number; unparsedLines: number; failuresByStage: ConsoleStageCount[];
  failuresByCause: ConsoleFailureCause[]; recentFailures: ConsolePipelineFailure[];
  processingStates: ConsoleStageCount[]; stuckItems: string[];
}
export interface ConsoleKeyStats {
  total: number; active: number; inactive: number; byDomain: Record<string, number>;
  byRole: Record<string, number>; oldestActiveDays: number;
}
export interface ConsoleSessionStats {
  total: number; live: number; expired: number; byDomain: Record<string, number>;
  byIsolation: Record<string, number>;
}
export interface ConsoleAuditStats {
  total: number; byDomain: Record<string, number>; byEventType: Record<string, number>;
  errorRate: number; recent: { id: string; domain: string; eventType: string; timestamp: string }[];
}
export interface ConsoleAccess { databasePresent: boolean; keys: ConsoleKeyStats; sessions: ConsoleSessionStats; audit: ConsoleAuditStats; note: string; }
export interface ConsoleModels { workers: Record<string, string>; note: string; }
export interface ConsoleProvenance { sourceUrl: string; fetchedOn: string; sha256: string; isStub: boolean; shaValid: boolean; }
export interface ConsoleCorpusRecord {
  domain: string; recordId: string; parentId: string; title: string; subtitle: string;
  language: string; text: string; preview: string; textLength: number;
  provenance: ConsoleProvenance; attributes: Record<string, string>;
}
export interface ConsoleRecordsPage { records: ConsoleCorpusRecord[]; nextPageToken: string; totalSize: number; facets: ConsoleFacet[]; }
export interface ConsoleRecordQuery {
  domain: string; query?: string; provenance?: "ok" | "stub" | "invalid_sha";
  facetField?: string; facetValue?: string; pageSize?: number; pageToken?: string;
}
export interface ConsoleIssuableDomain { domain: string; roles: string[]; }
export interface ConsoleUnavailableDomain { domain: string; reason: string; }
export interface ConsoleIssuableDomains { domains: ConsoleIssuableDomain[]; unavailableDomains: ConsoleUnavailableDomain[]; }
export interface CallOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}
export interface ConsolePort {
  health(opts?: CallOptions): Promise<ConsoleHealth>;
  qualityOverview(apiKey: string, opts?: CallOptions): Promise<ConsoleQuality>;
  pipelineHealth(apiKey: string, opts?: CallOptions): Promise<ConsolePipeline>;
  accessInsight(apiKey: string, opts?: CallOptions): Promise<ConsoleAccess>;
  models(opts?: CallOptions): Promise<ConsoleModels>;
  domainQuality(domain: string, apiKey: string, opts?: CallOptions): Promise<ConsoleDomainQuality>;
  listRecords(query: ConsoleRecordQuery, apiKey: string, opts?: CallOptions): Promise<ConsoleRecordsPage>;
  getRecord(domain: string, recordId: string, apiKey: string, opts?: CallOptions): Promise<ConsoleCorpusRecord>;
  issuableDomains(apiKey: string, opts?: CallOptions): Promise<ConsoleIssuableDomains>;
}
