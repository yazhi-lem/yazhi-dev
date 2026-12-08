/** Pure wire -> contract normalisation, tested without a channel. Fails shut:
    a missing nested block is a 502, never a half-filled DTO. */

import type { ConsoleHealth, ConsolePublicHealth } from "./contract";
import { ConsoleError } from "./error";

const rec = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

function block<T>(raw: unknown, name: string, read: (r: Record<string, unknown>) => T): T {
  if (!rec(raw)) throw new ConsoleError(502, "internal", `yazhi-api returned no ${name} block.`);
  return read(raw);
}

/** `HealthSnapshot` → `ConsoleHealth` (snake_case, int64-as-string). */
export function toHealth(raw: unknown): ConsoleHealth {
  if (!rec(raw)) throw new ConsoleError(502, "internal", "yazhi-api returned no health snapshot.");
  return {
    status: raw.status === "ok" ? "ok" : "degraded",
    version: str(raw.version),
    uptimeSeconds: num(raw.uptime_seconds),
    sovereignty: block(raw.sovereignty, "sovereignty", (s) => ({
      externalCalls: num(s.external_calls),
      inferenceLocal: s.inference_local === true,
      dataResidency: str(s.data_residency),
      lastAuditTs: str(s.last_audit_ts),
    })),
    resources: block(raw.resources, "resources", (r) => ({
      gpuPct: num(r.gpu_pct),
      gpuAvailable: r.gpu_available === true,
      memoryUsedMb: num(r.memory_used_mb),
    })),
    components: block(raw.components, "components", (c) => ({
      rag: str(c.rag),
      memory: str(c.memory),
      orchestrator: str(c.orchestrator),
      auth: str(c.auth),
    })),
  };
}

/** Narrow the operator DTO to what an anonymous caller may see. `sovereignty`
    and `resources` stay on `/api/console/monitoring`, behind an operator key. */
export function toPublicHealth(health: ConsoleHealth): ConsolePublicHealth {
  return {
    status: health.status,
    version: health.version,
    uptimeSeconds: health.uptimeSeconds,
    components: health.components,
  };
}
