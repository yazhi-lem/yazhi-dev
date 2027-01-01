/** Reject cross-site state-changing requests. Kept free of Circle/gRPC
    imports so route handlers that only need this check do not pull
    @grpc/proto-loader (protobufjs codegen) into the Cloudflare worker. */
import type { NextRequest } from "next/server";

export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin fetches from older browsers omit it
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
