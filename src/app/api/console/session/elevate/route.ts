import { NextRequest } from "next/server";
import { ConsoleError } from "@/lib/console/error";
import { fail, ok } from "@/lib/console/respond";
import {
  INACTIVE, dropElevation, elevate, requireCsrf, requireSameOrigin, toSessionError,
} from "@/lib/console/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failure = (err: unknown) => {
  const error = toSessionError(err);
  console.error("[console] elevate failed:", error.code);
  return fail(error);
};

/** POST { reason } → enter admin mode. The token stays server-side, sealed in
    the admin cookie; yazhi-api's audit trail does not see the elevation (see
    docs/CONSOLE.md §Known behaviour). */
export async function POST(req: NextRequest) {
  try {
    requireSameOrigin(req);
    requireCsrf(req);
    const body = await req.json().catch(() => null);
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    if (reason.length < 1 || reason.length > 200) {
      throw new ConsoleError(400, "invalid_argument", "Give a reason of 200 characters or fewer.");
    }
    return ok({ adminMode: await elevate(reason) });
  } catch (err) {
    return failure(err);
  }
}

/** DELETE → leave admin mode and forget the token. */
export async function DELETE(req: NextRequest) {
  try {
    requireSameOrigin(req);
    requireCsrf(req);
    await dropElevation();
    return ok({ adminMode: INACTIVE });
  } catch (err) {
    return failure(err);
  }
}
