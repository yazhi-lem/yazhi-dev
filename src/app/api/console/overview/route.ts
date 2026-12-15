import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/circle/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PORTAL_URL = process.env.YAZHI_PORTAL_URL?.replace(/\/+$/, "");

/** GET /api/console/overview — proxies yazhi-api /api/portal/overview when configured,
    returning current Circle account metadata alongside live or local-preview status. */
export async function GET() {
  let account = null;
  try {
    account = await currentAccount();
  } catch {
    account = null;
  }

  if (PORTAL_URL) {
    try {
      const res = await fetch(`${PORTAL_URL}/api/portal/overview`, {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json({ mode: "live", account, ...data });
      }
    } catch {
      // fall through to local-preview
    }
  }

  return NextResponse.json({
    mode: "local-preview",
    account,
    demo: true,
  });
}
