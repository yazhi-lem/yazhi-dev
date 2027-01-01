/** Reject cross-site state-changing requests. Kept free of Circle/gRPC
    imports so route handlers that only need this check do not pull
    @grpc/proto-loader (protobufjs codegen) into the Cloudflare worker.

    A request passes only when it shows it came from this site:
      - an Origin header whose host matches the Host header, or
      - no Origin header, but Sec-Fetch-Site: same-origin (sent by the
        browser itself; page scripts cannot set it).
    A request with neither is refused, so a caller that simply leaves
    Origin out no longer gets through. Browsers send Origin on every
    POST, including same-origin fetch, so the site's own calls pass. */
import type { NextRequest } from "next/server";

export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") === "same-origin";
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
