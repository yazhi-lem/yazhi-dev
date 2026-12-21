import { NextResponse } from "next/server";
import { getAccessToken } from "@/lib/circle/session";
import { portalHeaders, shapeCatalogServices } from "@/lib/console/bff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/console/catalog — public, secret-free read-only service catalog.
    Whitelists safe catalog fields and forwards the Circle bearer token when
    a session cookie is present. */
export async function GET() {
  const portalUrl = process.env.YAZHI_PORTAL_URL?.replace(/\/+$/, "");

  if (portalUrl) {
    try {
      const token = await getAccessToken().catch(() => null);
      const res = await fetch(`${portalUrl}/api/portal/catalog`, {
        method: "GET",
        headers: portalHeaders(token),
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const raw = await res.json().catch(() => null);
        return NextResponse.json({ mode: "live", services: shapeCatalogServices(raw) });
      }
    } catch {
      // fall through to local-preview
    }
  }

  return NextResponse.json({ mode: "local-preview", services: null });
}
