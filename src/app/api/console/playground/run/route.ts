import { NextRequest, NextResponse } from "next/server";
import { sameOrigin } from "@/lib/circle/session";
import { readBoundedBody } from "@/lib/api/handlers/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PORTAL_URL = process.env.YAZHI_PORTAL_URL?.replace(/\/+$/, "");
const MAX_BODY_BYTES = 32 * 1024;

/** POST /api/console/playground/run — forwards playground requests to yazhi-api
    /api/portal/playground/run when YAZHI_PORTAL_URL is configured. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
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

  if (!PORTAL_URL) {
    return NextResponse.json({ mode: "local-preview", upstream: null });
  }

  try {
    const res = await fetch(`${PORTAL_URL}/api/portal/playground/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
