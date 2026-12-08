import "server-only";

/** Server-only gRPC adapter. Inline protos match `services/yazhi/proto/` on
    yazhi-api `main`. Health and models are exempt from the API-key
    interceptor; insight reads carry the operator's bearer. Each call opens its
    own short-lived client and closes it, so a route holds no channel. */

import * as grpc from "@grpc/grpc-js";
import { fromJSON } from "@grpc/proto-loader";
import * as protobuf from "protobufjs";
import type {
  CallOptions, ConsoleAccess, ConsoleCorpusRecord, ConsoleDomainQuality, ConsoleHealth,
  ConsoleIssuableDomains, ConsoleModels, ConsolePipeline, ConsolePort, ConsoleQuality,
  ConsoleRecordQuery, ConsoleRecordsPage,
} from "./contract";
import { ConsoleError, toConsoleError } from "./error";
import { toAccess, toDomainQuality, toModels, toPipeline, toQuality, toRecord, toRecords } from "./insight";
import { toIssuable } from "./keys";
import { toHealth } from "./normalize";

const SYSTEM_PROTO = `
syntax = "proto3";
package yazhi.v1;
service YazhiSystem {
  rpc GetHealth(GetHealthRequest) returns (HealthSnapshot);
  rpc ListModels(ListModelsRequest) returns (ListModelsResponse);
}
message GetHealthRequest {}
message Sovereignty {
  int32 external_calls = 1; bool inference_local = 2;
  string data_residency = 3; string last_audit_ts = 4;
}
message Resources { int32 gpu_pct = 1; bool gpu_available = 2; int32 memory_used_mb = 3; }
message Components { string rag = 1; string memory = 2; string orchestrator = 3; string auth = 4; }
message HealthSnapshot {
  string status = 1; string version = 2; int64 uptime_seconds = 3;
  Sovereignty sovereignty = 4; Resources resources = 5; Components components = 6;
}
message ListModelsRequest {}
message ListModelsResponse { map<string, string> workers = 1; string note = 2; }
`;

const INSIGHT_PROTO = `
syntax = "proto3";
package yazhi.insight.v1;
service YazhiInsight {
  rpc GetQualityOverview(GetQualityOverviewRequest) returns (QualityOverview);
  rpc GetPipelineHealth(GetPipelineHealthRequest) returns (PipelineHealth);
  rpc GetAccessInsight(GetAccessInsightRequest) returns (AccessInsight);
  rpc GetDomainQuality(GetDomainQualityRequest) returns (DomainQuality);
  rpc ListRecords(ListRecordsRequest) returns (ListRecordsResponse);
  rpc GetRecord(GetRecordRequest) returns (CorpusRecord);
}
message GetQualityOverviewRequest {}
message GetPipelineHealthRequest {}
message GetAccessInsightRequest {}
message GetDomainQualityRequest { string domain = 1; }
message GetRecordRequest { string domain = 1; string record_id = 2; }
message ListRecordsRequest { string domain = 1; string query = 2; map<string, string> filters = 3; int32 page_size = 4; string page_token = 5; }
message Provenance { string source_url = 1; string fetched_on = 2; string sha256 = 3; bool is_stub = 4; bool sha_valid = 5; }
message CorpusRecord {
  string domain = 1; string record_id = 2; string parent_id = 3; string title = 4; string subtitle = 5;
  string language = 6; string text = 7; string preview = 8; int32 text_length = 9;
  Provenance provenance = 10; map<string, string> attributes = 11;
}
message ListRecordsResponse { repeated CorpusRecord records = 1; string next_page_token = 2; int32 total_size = 3; repeated Facet facets = 4; }
message Finding { string code = 1; string severity = 2; string domain = 3; string title = 4; string detail = 5; int32 count = 6; repeated string examples = 7; }
message FacetValue { string value = 1; int32 count = 2; }
message Facet { string field = 1; repeated FacetValue values = 2; }
message CorpusStats { string domain = 1; int32 record_count = 2; int32 parent_count = 3; int64 total_chars = 4; map<string, int32> by_language = 5; repeated Facet facets = 6; repeated string unreadable_files = 7; }
message ValidationSummary { string record_id = 1; string kind = 2; string status = 3; string report_date = 4; string path = 5; int32 section_count = 6; int32 char_count = 7; int32 error_count = 8; int32 warning_count = 9; int32 nfc_violations = 10; string parse_error = 11; }
message DomainQuality { string domain = 1; string label = 2; bool has_corpus = 3; bool has_retriever = 4; string model = 5; int32 score = 6; CorpusStats stats = 7; int32 validated_parents = 8; int32 total_parents = 9; double coverage_pct = 10; repeated Finding findings = 11; repeated ValidationSummary reports = 12; }
message QualityOverview { string generated_at = 1; repeated DomainQuality domains = 2; int32 score = 3; int32 total_records = 4; int32 total_findings = 5; int32 total_errors = 6; int32 total_warnings = 7; }
message StageCount { string stage = 1; int32 count = 2; }
message FailureCause { string cause = 1; int32 count = 2; repeated string stages = 3; repeated string examples = 4; }
message PipelineFailure { string timestamp = 1; string item_id = 2; string stage = 3; string reason = 4; string source = 5; }
message PipelineHealth { int32 total_failures = 1; int32 unparsed_lines = 2; repeated StageCount failures_by_stage = 3; repeated FailureCause failures_by_cause = 4; repeated PipelineFailure recent_failures = 5; repeated StageCount processing_states = 6; repeated string stuck_items = 7; }
message KeyStats { int32 total = 1; int32 active = 2; int32 inactive = 3; map<string, int32> by_domain = 4; map<string, int32> by_role = 5; int32 oldest_active_days = 6; }
message SessionStats { int32 total = 1; int32 live = 2; int32 expired = 3; map<string, int32> by_domain = 4; map<string, int32> by_isolation = 5; }
message AuditEvent { string id = 1; string domain = 2; string event_type = 3; string timestamp = 4; }
message AuditStats { int32 total = 1; map<string, int32> by_domain = 2; map<string, int32> by_event_type = 3; double error_rate = 4; repeated AuditEvent recent = 5; }
message AccessInsight { bool database_present = 1; KeyStats keys = 2; SessionStats sessions = 3; AuditStats audit = 4; string note = 5; }
`;

const KEYS_PROTO = `
syntax = "proto3";
package yazhi.v1;
service YazhiApiKeys {
  rpc ListIssuableDomains(ListIssuableDomainsRequest) returns (ListIssuableDomainsResponse);
}
message ListIssuableDomainsRequest {}
message IssuableDomain { string domain = 1; repeated string roles = 2; }
message UnavailableDomain { string domain = 1; string reason = 2; }
message ListIssuableDomainsResponse {
  repeated IssuableDomain domains = 1; repeated UnavailableDomain unavailable_domains = 2;
}
`;

const DEFAULT_TIMEOUT_MS = 8000;
type Unary = (
  request: object,
  metadata: grpc.Metadata,
  options: grpc.CallOptions,
  callback: (err: grpc.ServiceError | null, response: unknown) => void
) => void;
type Client = grpc.Client & Record<string, Unary>;
type Ctor = new (address: string, credentials: grpc.ChannelCredentials) => Client;

const cached = new Map<string, Ctor>();

function load(proto: string, service: string): Ctor {
  const key = `${service}`;
  const hit = cached.get(key);
  if (hit) return hit;
  const root = protobuf.parse(proto, { keepCase: true }).root;
  const def = fromJSON(root.toJSON(), { keepCase: true, longs: String, enums: String, defaults: true });
  const pkg = grpc.loadPackageDefinition(def) as unknown as { yazhi: { v1?: Record<string, Ctor>; insight?: { v1: Record<string, Ctor> } } };
  const ctor = service === "YazhiInsight" ? pkg.yazhi.insight?.v1?.[service] : pkg.yazhi.v1?.[service];
  if (!ctor) throw new ConsoleError(502, "internal", `unknown gRPC service ${service}`);
  cached.set(key, ctor);
  return ctor;
}

function target(): string {
  const value = process.env.YAZHI_GRPC_TARGET?.trim();
  if (!value) throw new ConsoleError(503, "not_configured", "yazhi-api is not configured for this Console.");
  return value;
}

/** Channels live just long enough to serve a burst. A dashboard polls health
    and `/overview` fires three RPCs at once; opening a TCP+TLS channel per call
    was the cost this pool removes. Each entry closes itself 30s after its last
    in-flight call, so an idle Console holds nothing. */
const CHANNEL_IDLE_MS = 30_000;
interface Pooled { client: Client; inflight: number; timer: ReturnType<typeof setTimeout> | null }
const pool = new Map<string, Pooled>();

function pooled(target: string, proto: string, service: string): Pooled {
  const id = `${target}|${service}`;
  const hit = pool.get(id);
  if (hit) return hit;
  const credentials = process.env.YAZHI_GRPC_TLS === "1" ? grpc.credentials.createSsl() : grpc.credentials.createInsecure();
  const entry: Pooled = { client: new (load(proto, service))(target, credentials), inflight: 0, timer: null };
  pool.set(id, entry);
  return entry;
}

function release(id: string, entry: Pooled): void {
  entry.inflight -= 1;
  if (entry.inflight > 0) return;
  if (entry.timer) clearTimeout(entry.timer);
  entry.timer = setTimeout(() => {
    if (entry.inflight > 0) return;
    entry.client.close();
    if (pool.get(id) === entry) pool.delete(id);
  }, CHANNEL_IDLE_MS);
  // A pending idle close must never hold the process open.
  (entry.timer as unknown as { unref?: () => void }).unref?.();
}

function callUnary(client: Client, method: string, request: object, apiKey: string | undefined, opts: CallOptions): Promise<unknown> {
  const timeoutMs = Math.max(1, opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new ConsoleError(503, "upstream_unavailable", "The Console request was cancelled."));
    if (opts.signal?.aborted) return onAbort();
    opts.signal?.addEventListener("abort", onAbort, { once: true });
    const metadata = new grpc.Metadata();
    if (apiKey) metadata.set("authorization", `Bearer ${apiKey}`);
    client[method](request, metadata, { deadline: Date.now() + timeoutMs }, (err, response) => {
      opts.signal?.removeEventListener("abort", onAbort);
      if (err) reject(toConsoleError(err));
      else resolve(response);
    });
  });
}

async function invoke(proto: string, service: string, method: string, request: object, apiKey: string | undefined, opts: CallOptions): Promise<unknown> {
  const host = target();
  const entry = pooled(host, proto, service);
  const id = `${host}|${service}`;
  if (entry.timer) {
    clearTimeout(entry.timer);
    entry.timer = null;
  }
  entry.inflight += 1;
  try {
    return await callUnary(entry.client, method, request, apiKey, opts);
  } finally {
    release(id, entry);
  }
}

export function grpcPort(): ConsolePort {
  return {
    async health(opts: CallOptions = {}): Promise<ConsoleHealth> {
      return toHealth(await invoke(SYSTEM_PROTO, "YazhiSystem", "GetHealth", {}, undefined, opts));
    },
    async qualityOverview(apiKey: string, opts: CallOptions = {}): Promise<ConsoleQuality> {
      return toQuality(await invoke(INSIGHT_PROTO, "YazhiInsight", "GetQualityOverview", {}, apiKey, opts));
    },
    async pipelineHealth(apiKey: string, opts: CallOptions = {}): Promise<ConsolePipeline> {
      return toPipeline(await invoke(INSIGHT_PROTO, "YazhiInsight", "GetPipelineHealth", {}, apiKey, opts));
    },
    async accessInsight(apiKey: string, opts: CallOptions = {}): Promise<ConsoleAccess> {
      return toAccess(await invoke(INSIGHT_PROTO, "YazhiInsight", "GetAccessInsight", {}, apiKey, opts));
    },
    async models(opts: CallOptions = {}): Promise<ConsoleModels> {
      return toModels(await invoke(SYSTEM_PROTO, "YazhiSystem", "ListModels", {}, undefined, opts));
    },
    async domainQuality(domain: string, apiKey: string, opts: CallOptions = {}): Promise<ConsoleDomainQuality> {
      return toDomainQuality(await invoke(INSIGHT_PROTO, "YazhiInsight", "GetDomainQuality", { domain }, apiKey, opts));
    },
    async listRecords(query: ConsoleRecordQuery, apiKey: string, opts: CallOptions = {}): Promise<ConsoleRecordsPage> {
      const filters: Record<string, string> = {};
      if (query.provenance) filters.provenance = query.provenance;
      if (query.facetField && query.facetValue) filters[query.facetField] = query.facetValue;
      return toRecords(await invoke(INSIGHT_PROTO, "YazhiInsight", "ListRecords", {
        domain: query.domain, query: query.query ?? "", filters,
        page_size: query.pageSize ?? 0, page_token: query.pageToken ?? "",
      }, apiKey, opts));
    },
    async getRecord(domain: string, recordId: string, apiKey: string, opts: CallOptions = {}): Promise<ConsoleCorpusRecord> {
      return toRecord(await invoke(INSIGHT_PROTO, "YazhiInsight", "GetRecord", { domain, record_id: recordId }, apiKey, opts));
    },
    async issuableDomains(apiKey: string, opts: CallOptions = {}): Promise<ConsoleIssuableDomains> {
      return toIssuable(await invoke(KEYS_PROTO, "YazhiApiKeys", "ListIssuableDomains", {}, apiKey, opts));
    },
  };
}
