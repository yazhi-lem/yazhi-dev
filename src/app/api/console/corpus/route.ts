import { NextRequest, NextResponse } from "next/server";
import { getConsolePort } from "@/lib/console";
import { errorBody } from "@/lib/console/error";
import { parseRecordsQuery } from "@/lib/console/insight";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failure = (err: unknown): NextResponse => {
  const error = toSessionError(err);
  console.error("[console] corpus failed:", error.code);
  return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
};

/** GET /api/console/corpus?domain=… → a page of corpus record previews. */
export async function GET(req: NextRequest) {
  try {
    const query = parseRecordsQuery(req.nextUrl.searchParams);
    await requireAdminMode();
    const key = await requireOperatorKey();
    const page = await (await getConsolePort()).listRecords(query, key);
    return NextResponse.json({ ok: true, page });
  } catch (err) {
    return failure(err);
  }
}
