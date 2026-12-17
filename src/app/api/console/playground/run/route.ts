import { NextRequest, NextResponse } from "next/server";
import { currentAccount, getAccessToken, sameOrigin } from "@/lib/circle/session";
import { readBoundedBody } from "@/lib/api/handlers/http";
import { portalHeaders, unauthorizedResponse } from "@/lib/console/bff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 32 * 1024;

/** POST /api/console/playground/run — requires same-origin and an authenticated
    Circle session; forwards playground requests to yazhi-api /api/portal/playground/run. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }

  let account = null;
  try {
    account = await currentAccount();
  } catch {
    account = null;
  }
  if (!account) {
    return unauthorizedResponse();
  }

  const read = await readBoundedBody(req, MAX_BODY_BYTES);
  if (!read.ok) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(read.body) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const portalUrl = process.env.YAZHI_PORTAL_URL?.replace(/\/+$/, "");
  if (!portalUrl) {
    return NextResponse.json({ mode: "local-preview", upstream: null });
  }

  try {
    const token = await getAccessToken().catch(() => null);
    const res = await fetch(`${portalUrl}/api/portal/playground/run`, {
      method: "POST",
      headers: portalHeaders(token, { "Content-Type": "application/json" }),
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({ mode: "live", upstream: data });
    }
  } catch {
    // fall through to local-preview
  }

  return NextResponse.json({ mode: "local-preview", upstream: null });
}
