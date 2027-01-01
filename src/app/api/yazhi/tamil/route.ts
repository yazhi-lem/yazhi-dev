import { NextRequest, NextResponse } from "next/server";
import { sameOrigin } from "@/lib/http/same-origin";
import { transcribeToTamil } from "@/lib/chat/tamil";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;

/** POST { text } → { text } — transcribe an English/Tanglish prompt into Tamil. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  let body: { text?: unknown };
  try {
    body = (await req.json()) as { text?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (typeof body.text !== "string") {
    return NextResponse.json({ error: "text must be a string" }, { status: 400 });
  }
  if (body.text.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 });
  }
  const text = await transcribeToTamil(body.text);
  return NextResponse.json({ text }, { headers: { "Cache-Control": "no-store" } });
}
