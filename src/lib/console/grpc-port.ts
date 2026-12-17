import "server-only";

/** Server-only gRPC adapter. Inline proto matches `system.proto`'s
    `YazhiSystem/GetHealth` (health is exempt, so no metadata). Each call uses
    its own short-lived client and closes it, so a route holds no channel. */

import * as grpc from "@grpc/grpc-js";
import { fromJSON } from "@grpc/proto-loader";
import * as protobuf from "protobufjs";
import type { CallOptions, ConsoleHealth, ConsolePort } from "./contract";
import { ConsoleError, toConsoleError } from "./error";
import { toHealth } from "./normalize";

const SYSTEM_PROTO = `
syntax = "proto3";
package yazhi.v1;
service YazhiSystem { rpc GetHealth(GetHealthRequest) returns (HealthSnapshot); }
message GetHealthRequest {}
message Sovereignty {
  int32 external_calls = 1; bool inference_local = 2;
  string data_residency = 3; string last_audit_ts = 4;
}
message Resources {
  int32 gpu_pct = 1; bool gpu_available = 2; int32 memory_used_mb = 3;
}
message Components {
  string rag = 1; string memory = 2; string orchestrator = 3; string auth = 4;
}
message HealthSnapshot {
  string status = 1; string version = 2; int64 uptime_seconds = 3;
  Sovereignty sovereignty = 4; Resources resources = 5; Components components = 6;
}
`;

const DEFAULT_TIMEOUT_MS = 8000;
type Unary = (
  request: object,
  metadata: grpc.Metadata,
  options: grpc.CallOptions,
  callback: (err: grpc.ServiceError | null, response: unknown) => void
) => void;

type SystemClient = grpc.Client & { GetHealth: Unary };
type SystemCtor = new (address: string, credentials: grpc.ChannelCredentials) => SystemClient;
let ctor: SystemCtor | null = null;

function systemClient(): SystemCtor {
  if (ctor) return ctor;
  const root = protobuf.parse(SYSTEM_PROTO, { keepCase: true }).root;
  const def = fromJSON(root.toJSON(), { keepCase: true, longs: String, enums: String, defaults: true });
  const pkg = grpc.loadPackageDefinition(def) as unknown as { yazhi: { v1: { YazhiSystem: SystemCtor } } };
  return (ctor = pkg.yazhi.v1.YazhiSystem);
}

function target(): string {
  const value = process.env.YAZHI_GRPC_TARGET?.trim();
  if (!value) {
    throw new ConsoleError(503, "not_configured", "yazhi-api is not configured for this Console.");
  }
  return value;
}

function callHealth(client: SystemClient, opts: CallOptions): Promise<unknown> {
  const timeoutMs = Math.max(1, opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  return new Promise((resolve, reject) => {
    const onAbort = () =>
      reject(new ConsoleError(503, "upstream_unavailable", "The Console health check was cancelled."));
    if (opts.signal?.aborted) return onAbort();
    opts.signal?.addEventListener("abort", onAbort, { once: true });
    client.GetHealth({}, new grpc.Metadata(), { deadline: Date.now() + timeoutMs }, (err, response) => {
      opts.signal?.removeEventListener("abort", onAbort);
      if (err) reject(toConsoleError(err));
      else resolve(response);
    });
  });
}

export function grpcPort(): ConsolePort {
  return {
    async health(opts: CallOptions = {}): Promise<ConsoleHealth> {
      const credentials =
        process.env.YAZHI_GRPC_TLS === "1"
          ? grpc.credentials.createSsl()
          : grpc.credentials.createInsecure();
      const Client = systemClient();
      const client = new Client(target(), credentials);
      try {
        return toHealth(await callHealth(client, opts));
      } finally {
        client.close();
      }
    },
  };
}
