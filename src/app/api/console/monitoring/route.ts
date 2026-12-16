import { NextResponse } from "next/server";
import { getConsolePort } from "@/lib/console";
import { errorBody } from "@/lib/console/error";
import { requireOperatorCaller, toSessionError } from "@/lib/console/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failure = (err: unknown): NextResponse => {
  const error = toSessionError(err);
  console.error("[console] monitoring failed:", error.code);
  return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
};

/** GET → service health and the model roster. Both RPCs are exempt, but the
    page is for operator keys, not Circle sessions. */
export async function GET() {
  try {
    await requireOperatorCaller();
    const port = await getConsolePort();
    const [health, models] = await Promise.all([port.health(), port.models()]);
    return NextResponse.json({ ok: true, monitoring: { health, models } });
  } catch (err) {
    return failure(err);
  }
}
