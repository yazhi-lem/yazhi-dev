import { NextRequest } from "next/server";
import { getConsolePort } from "@/lib/console";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";
import { fail, ok } from "@/lib/console/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/console/corpus/[domain]/[...recordId] → one record with full text.
    Next has already decoded the catch-all segments; decoding them again turns
    a record id with a literal `%` into a URIError and a false 502. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/console/corpus/[domain]/[...recordId]">) {
  try {
    await requireAdminMode();
    const key = await requireOperatorKey();
    const { domain, recordId } = await ctx.params;
    const record = await (await getConsolePort()).getRecord(domain, recordId.join("/"), key);
    return ok({ record });
  } catch (err) {
    const error = toSessionError(err);
    console.error("[console] record failed:", error.code);
    return fail(error);
  }
}
