import { NextResponse } from "next/server";
import { getConsolePort } from "@/lib/console";
import { errorBody } from "@/lib/console/error";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failure = (err: unknown): NextResponse => {
  const error = toSessionError(err);
  console.error("[console] issuable domains failed:", error.code);
  return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
};

/** GET → the domain/role catalog keys may be issued for. No key material. */
export async function GET() {
  try {
    await requireAdminMode();
    const key = await requireOperatorKey();
    const issuable = await (await getConsolePort()).issuableDomains(key);
    return NextResponse.json({ ok: true, issuable }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return failure(err);
  }
}
