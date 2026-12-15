import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/circle/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PORTAL_URL = process.env.YAZHI_PORTAL_URL?.replace(/\/+$/, "");

/** GET /api/console/keys — proxies yazhi-api /api/portal/keys when configured;
    never exposes server credentials to the browser. */
export async function GET() {
  let account = null;
  try {
    account = await currentAccount();
  } catch {
    account = null;
  }

  if (PORTAL_URL) {
    try {
      const res = await fetch(`${PORTAL_URL}/api/portal/keys`, {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const keys = await res.json();
        return NextResponse.json({ mode: "live", account, keys });
      }
    } catch {
      // fall through to local-preview
    }
  }

  return NextResponse.json({ mode: "local-preview", account, keys: null });
}
