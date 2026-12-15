import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PORTAL_URL = process.env.YAZHI_PORTAL_URL?.replace(/\/+$/, "");
const API_URL = process.env.YAZHI_API_URL?.replace(/\/+$/, "");
const GRPC_TARGET = process.env.YAZHI_GRPC_TARGET;

/** GET /api/console/health — probes yazhi-api portal/gateway health server-side.
    Never exposes internal secrets; degrades cleanly to local-preview when offline. */
export async function GET() {
  const target = PORTAL_URL ? `${PORTAL_URL}/api/portal/health` : API_URL ? `${API_URL}/health` : null;

  if (!target) {
    return NextResponse.json({
      status: "ok",
      mode: "local-preview",
      portalConnected: false,
      grpcConfigured: Boolean(GRPC_TARGET),
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const res = await fetch(target, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({
      status: res.ok ? "ok" : "degraded",
      mode: res.ok ? "live" : "degraded",
      portalConnected: res.ok,
      grpcConfigured: Boolean(GRPC_TARGET),
      upstream: data,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({
      status: "ok",
      mode: "local-preview",
      portalConnected: false,
      grpcConfigured: Boolean(GRPC_TARGET),
      timestamp: new Date().toISOString(),
    });
  }
}
