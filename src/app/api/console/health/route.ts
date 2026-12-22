import { NextResponse } from "next/server";
import { getAccessToken } from "@/lib/circle/session";
import { portalHeaders, shapeHealthPayload } from "@/lib/console/bff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/console/health — public, secret-free liveness/status endpoint.
    Answers local-preview when nothing is configured and unreachable when the
    configured yazhi-api does not answer, whitelists upstream fields,
    and forwards the Circle bearer token when a session cookie is present. */
export async function GET() {
  const portalUrl = process.env.YAZHI_PORTAL_URL?.replace(/\/+$/, "");
  const apiUrl = process.env.YAZHI_API_URL?.replace(/\/+$/, "");
  const grpcTarget = process.env.YAZHI_GRPC_TARGET;
  const target = portalUrl ? `${portalUrl}/api/portal/health` : apiUrl ? `${apiUrl}/health` : null;

  if (!target) {
    return NextResponse.json({
      status: "ok",
      mode: "local-preview",
      portalConnected: false,
      grpcConfigured: Boolean(grpcTarget),
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const token = await getAccessToken().catch(() => null);
    const res = await fetch(target, {
      method: "GET",
      headers: portalHeaders(token),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({
      status: res.ok ? "ok" : "degraded",
      mode: res.ok ? "live" : "degraded",
      portalConnected: res.ok,
      grpcConfigured: Boolean(grpcTarget),
      upstream: shapeHealthPayload(data),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({
      status: "degraded",
      mode: "unreachable",
      portalConnected: false,
      grpcConfigured: Boolean(grpcTarget),
      timestamp: new Date().toISOString(),
    });
  }
}
