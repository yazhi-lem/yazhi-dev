import { NextRequest, NextResponse } from "next/server";
import { getConsolePort } from "@/lib/console";
import { errorBody } from "@/lib/console/error";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failure = (err: unknown): NextResponse => {
  const error = toSessionError(err);
  console.error("[console] record failed:", error.code);
  return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
};

/** GET /api/console/corpus/[domain]/[...recordId] → one record with full text. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/console/corpus/[domain]/[...recordId]">) {
  try {
    await requireAdminMode();
    const key = await requireOperatorKey();
    const { domain, recordId } = await ctx.params;
    const id = recordId.map((part) => decodeURIComponent(part)).join("/");
    const record = await (await getConsolePort()).getRecord(domain, id, key);
    return NextResponse.json({ ok: true, record });
  } catch (err) {
    return failure(err);
  }
}
