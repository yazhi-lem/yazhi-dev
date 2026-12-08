import { NextRequest } from "next/server";
import { getConsolePort } from "@/lib/console";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";
import { fail, ok } from "@/lib/console/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/console/domains/[domain] → one domain's quality detail. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/console/domains/[domain]">) {
  try {
    await requireAdminMode();
    const key = await requireOperatorKey();
    const { domain } = await ctx.params;
    const data = await (await getConsolePort()).domainQuality(domain, key);
    return ok({ domain: data });
  } catch (err) {
    const error = toSessionError(err);
    console.error("[console] domain failed:", error.code);
    return fail(error);
  }
}
