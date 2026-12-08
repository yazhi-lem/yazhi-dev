import { getConsolePort } from "@/lib/console";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";
import { fail, ok } from "@/lib/console/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
    return ok({ overview: { quality, pipeline, access } });
  } catch (err) {
    const error = toSessionError(err);
    console.error("[console] overview failed:", error.code);
    return fail(error);
  }
}
