import { NextRequest, NextResponse } from "next/server";
import { getConsolePort } from "@/lib/console";
import { errorBody } from "@/lib/console/error";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failure = (err: unknown): NextResponse => {
  const error = toSessionError(err);
  console.error("[console] domain failed:", error.code);
  return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
};

/** GET /api/console/domains/[domain] → one domain's quality detail. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/console/domains/[domain]">) {
  try {
    await requireAdminMode();
    const key = await requireOperatorKey();
    const { domain } = await ctx.params;
    const data = await (await getConsolePort()).domainQuality(domain, key);
    return NextResponse.json({ ok: true, domain: data });
  } catch (err) {
    return failure(err);
  }
}
