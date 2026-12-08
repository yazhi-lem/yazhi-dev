/** Contract tests for the Console boundary — no channel, no server. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { ConsoleError, errorBody, toConsoleError } from "./error.ts";
import { toHealth, toPublicHealth } from "./normalize.ts";

const RAW = {
  status: "ok",
  version: "0.3.0",
  uptime_seconds: "1234",
  sovereignty: {
    external_calls: 0,
    inference_local: true,
    data_residency: "on-prem",
    last_audit_ts: "2026-12-02T09:00:00Z",
  },
  resources: { gpu_pct: 12, gpu_available: true, memory_used_mb: 4096 },
  components: { rag: "ready", memory: "ready", orchestrator: "not_implemented", auth: "ready" },
};

test("toHealth maps snake_case, coerces int64, and never says ok for an unknown status", () => {
  const health = toHealth(RAW);
  assert.equal(health.status, "ok");
  assert.equal(health.uptimeSeconds, 1234);
  assert.equal(health.sovereignty.externalCalls, 0);
  assert.equal(health.sovereignty.inferenceLocal, true);
  assert.equal(health.sovereignty.dataResidency, "on-prem");
  assert.equal(health.resources.gpuAvailable, true);
  assert.equal(health.components.orchestrator, "not_implemented");
  assert.equal(toHealth({ ...RAW, status: "weird" }).status, "degraded");
  assert.equal(toHealth({ ...RAW, status: undefined }).status, "degraded");
});

test("toHealth fails closed when a nested block is missing", () => {
  for (const field of ["sovereignty", "resources", "components"]) {
    assert.throws(
      () => toHealth({ ...RAW, [field]: undefined }),
      (err) => err instanceof ConsoleError && err.status === 502 && err.code === "internal"
    );
  }
  assert.throws(
    () => toHealth(null),
    (err) => err instanceof ConsoleError && err.code === "internal"
  );
});

test("toConsoleError maps the gRPC status numbers", () => {
  const cases = [
    [3, 400, "invalid_argument"], [4, 503, "upstream_unavailable"],
    [5, 404, "not_found"], [6, 409, "conflict"],
    [7, 403, "forbidden"], [8, 429, "rate_limited"],
    [13, 502, "internal"], [14, 503, "upstream_unavailable"],
    [16, 401, "unauthenticated"], [99, 502, "internal"],
  ];
  for (const [code, status, expected] of cases) {
    const err = toConsoleError({ code, details: "upstream said something" });
    assert.equal(err.status, status);
    assert.equal(err.code, expected);
  }
  assert.equal(toConsoleError({ code: "14" }).code, "upstream_unavailable");
});

test("toConsoleError hides 5xx details and keeps a short 4xx hint", () => {
  assert.equal(toConsoleError({ code: 14, details: "connect ECONNREFUSED 10.0.0.1" }).hint, undefined);
  assert.equal(toConsoleError({ code: 3, details: "name is required" }).hint, "name is required");
  assert.equal(toConsoleError({ code: 3, details: "x".repeat(201) }).hint, undefined);
});

test("errorBody carries the contract and marks 429/503 retryable", () => {
  const error = new ConsoleError(503, "not_configured", "yazhi-api is not configured.");
  assert.deepEqual(errorBody(error), { code: "not_configured", message: "yazhi-api is not configured." });
  assert.equal(error.retryable, true);
  assert.equal(new ConsoleError(403, "forbidden", "no").retryable, false);
});

test("toPublicHealth drops resource pressure and sovereignty", () => {
  const pub = toPublicHealth(toHealth(RAW));
  assert.deepEqual(pub, {
    status: "ok",
    version: "0.3.0",
    uptimeSeconds: 1234,
    components: { rag: "ready", memory: "ready", orchestrator: "not_implemented", auth: "ready" },
  });
  assert.equal("resources" in pub, false);
  assert.equal("sovereignty" in pub, false);
});
