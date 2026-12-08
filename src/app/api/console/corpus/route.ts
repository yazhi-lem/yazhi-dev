import { NextRequest } from "next/server";
import { getConsolePort } from "@/lib/console";
import { parseRecordsQuery } from "@/lib/console/insight";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";
import { fail, ok } from "@/lib/console/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/console/corpus?domain=… → a page of corpus record previews. */
export async function GET(req: NextRequest) {
  try {
    const query = parseRecordsQuery(req.nextUrl.searchParams);
    await requireAdminMode();
    const key = await requireOperatorKey();
    const page = await (await getConsolePort()).listRecords(query, key);
    return ok({ page });
  } catch (err) {
    const error = toSessionError(err);
    console.error("[console] corpus failed:", error.code);
    return fail(error);
  }
}
