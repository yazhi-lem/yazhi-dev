import { NextResponse } from "next/server";
import { currentAccount, getAccessToken } from "@/lib/circle/session";
import { portalHeaders, unauthorizedResponse } from "@/lib/console/bff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/console/overview — requires an authenticated Circle session; proxies
    yazhi-api /api/portal/overview with the session bearer token when configured. */
export async function GET() {
  let account = null;
  try {
    account = await currentAccount();
  } catch {
    account = null;
  }
  if (!account) {
    return unauthorizedResponse();
  }

  const portalUrl = process.env.YAZHI_PORTAL_URL?.replace(/\/+$/, "");
  if (portalUrl) {
    try {
      const token = await getAccessToken().catch(() => null);
      const res = await fetch(`${portalUrl}/api/portal/overview`, {
        method: "GET",
        headers: portalHeaders(token),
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
