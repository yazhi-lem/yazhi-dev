import { NextRequest, NextResponse } from "next/server";
import { isJsonObject, readBoundedText } from "@/lib/http/json-body";
import { sameOrigin } from "@/lib/http/same-origin";
import { transcribeToTamil } from "@/lib/chat/tamil";
import { UpstreamTimeoutError } from "@/lib/chat/upstream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;

/** POST { text } → { text } — transcribe an English/Tanglish prompt into Tamil. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  const rawBody = await readBoundedText(req, MAX_BODY_BYTES);
  if (rawBody === null) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!isJsonObject(body)) {
    return NextResponse.json({ error: "JSON body must be an object" }, { status: 400 });
  }
  if (typeof body.text !== "string") {
    return NextResponse.json({ error: "text must be a string" }, { status: 400 });
  }
  if (body.text.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 });
  }
  let text: string;
  try {
    text = await transcribeToTamil(body.text, req.signal);
  } catch (err) {
    if (err instanceof UpstreamTimeoutError) {
      return NextResponse.json({ error: "யாழி பதில் தாமதமாகிறது — சிறிது நேரம் கழித்து முயற்சிக்கவும்." }, { status: 504 });
    }
    throw err;
  }
  return NextResponse.json({ text }, { headers: { "Cache-Control": "no-store" } });
}
