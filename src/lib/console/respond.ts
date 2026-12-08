/** The one JSON shape for `/api/console/*`: every answer, success or failure,
    is `Cache-Control: no-store`. These bodies carry operator key catalogs,
    corpus text and admin roll-ups — a proxy or browser cache must never hold
    one, and a route should not have to remember the header. */

import { NextResponse } from "next/server";
import type { ConsoleError } from "./error";
import { errorBody } from "./error";

export const NO_STORE = { "Cache-Control": "no-store" } as const;

export function ok(body: Record<string, unknown>, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, ...body }, {
    ...init,
    headers: { ...NO_STORE, ...(init?.headers as Record<string, string> | undefined) },
  });
}

export function fail(error: ConsoleError): NextResponse {
  return NextResponse.json(
    { ok: false, error: errorBody(error) },
    { status: error.status, headers: NO_STORE },
  );
}
