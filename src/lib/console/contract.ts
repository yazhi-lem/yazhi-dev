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
export interface CallOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}
export interface ConsolePort {
  health(opts?: CallOptions): Promise<ConsoleHealth>;
}
