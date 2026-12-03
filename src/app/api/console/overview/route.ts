import { NextResponse } from "next/server";
import { getConsolePort } from "@/lib/console";
import { errorBody } from "@/lib/console/error";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failure = (err: unknown): NextResponse => {
  const error = toSessionError(err);
  console.error("[console] overview failed:", error.code);
  return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
};

/** GET → quality, pipeline and access roll-ups in one read.
    Admin mode proves an `*.admin` key until `DescribeCaller` lands. */
export async function GET() {
  try {
    await requireAdminMode();
    const key = await requireOperatorKey();
    const port = await getConsolePort();
    const [quality, pipeline, access] = await Promise.all([
      port.qualityOverview(key),
      port.pipelineHealth(key),
      port.accessInsight(key),
    ]);
    return NextResponse.json({ ok: true, overview: { quality, pipeline, access } });
  } catch (err) {
    return failure(err);
  }
}
