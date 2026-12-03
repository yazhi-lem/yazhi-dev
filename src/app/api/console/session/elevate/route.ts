import { NextRequest, NextResponse } from "next/server";
import { ConsoleError, errorBody } from "@/lib/console/error";
import {
  INACTIVE, dropElevation, elevate, requireCsrf, requireSameOrigin, toSessionError,
} from "@/lib/console/session";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const failure = (err: unknown): NextResponse => {
  const error = toSessionError(err);
  console.error("[console] elevate failed:", error.code);
  return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
};
/** POST { reason } → enter admin mode. The token stays server-side. */
export async function POST(req: NextRequest) {
  try {
    requireSameOrigin(req);
    requireCsrf(req);
    const body = await req.json().catch(() => null);
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    if (reason.length < 1 || reason.length > 200) {
      throw new ConsoleError(400, "invalid_argument", "Give a reason of 200 characters or fewer.");
    }
    return NextResponse.json({ ok: true, adminMode: await elevate(reason) });
  } catch (err) {
    return failure(err);
  }
}
/** DELETE → leave admin mode and forget the token. */
export async function DELETE(req: NextRequest) {
  try {
    requireSameOrigin(req);
    requireCsrf(req);
    await dropElevation();
    return NextResponse.json({ ok: true, adminMode: INACTIVE });
  } catch (err) {
    return failure(err);
  }
}
