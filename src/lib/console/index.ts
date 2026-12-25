import "server-only";

/** The Console's only door to yazhi-api. gRPC today; a JSON `httpPort` can
    implement the same `ConsolePort` later. */

import type { ConsolePort } from "./contract";

export function consoleConfigured(): boolean {
  return Boolean(process.env.YAZHI_GRPC_TARGET?.trim());
}

export async function getConsolePort(): Promise<ConsolePort> {
  if (!consoleConfigured()) {
    const { ConsoleError } = await import("./error");
    throw new ConsoleError(503, "not_configured", "yazhi-api is not configured for this Console.");
  }
  const { grpcPort } = await import("./grpc-port");
  return grpcPort();
}
