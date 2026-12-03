import { NextRequest, NextResponse } from "next/server";
import { getConsolePort } from "@/lib/console";
import { ConsoleError, errorBody } from "@/lib/console/error";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VIEWS = ["quality", "pipeline", "access"] as const;
type View = (typeof VIEWS)[number];

const failure = (err: unknown): NextResponse => {
  const error = toSessionError(err);
  console.error("[console] insight failed:", error.code);
  return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
};

/** GET /api/console/insight/{quality|pipeline|access}. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/console/insight/[view]">) {
  try {
    const { view } = await ctx.params;
    if (!VIEWS.includes(view as View)) {
      throw new ConsoleError(400, "invalid_argument", "Unknown insight view.");
    }
    await requireAdminMode();
    const key = await requireOperatorKey();
    const port = await getConsolePort();
    const data =
      view === "quality"
        ? await port.qualityOverview(key)
        : view === "pipeline"
          ? await port.pipelineHealth(key)
          : await port.accessInsight(key);
    return NextResponse.json({ ok: true, view, data });
  } catch (err) {
    return failure(err);
  }
}
