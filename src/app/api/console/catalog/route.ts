import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PORTAL_URL = process.env.YAZHI_PORTAL_URL?.replace(/\/+$/, "");

/** GET /api/console/catalog — proxies yazhi-api /api/portal/catalog when configured. */
export async function GET() {
  if (PORTAL_URL) {
    try {
      const res = await fetch(`${PORTAL_URL}/api/portal/catalog`, {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const services = await res.json();
        return NextResponse.json({ mode: "live", services });
      }
    } catch {
      // fall through to local-preview
    }
  }

  return NextResponse.json({ mode: "local-preview", services: null });
}
