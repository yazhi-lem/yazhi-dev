import { NextRequest, NextResponse } from "next/server";
import { isJsonObject, readBoundedText } from "@/lib/http/json-body";
import { sameOrigin } from "@/lib/http/same-origin";
import { streamYazhiFromSarvam } from "@/lib/chat/sarvam";
import { UpstreamTimeoutError } from "@/lib/chat/upstream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;

/** POST { messages } → NDJSON stream from the Yazhi Harness via Sarvam AI.
    The strong Tamil system instructions live server-side in
    src/lib/chat/yazhi-harness.ts and are never accepted from the client. */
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

  if (!Array.isArray(body.messages)) {
    return NextResponse.json({ error: "messages must be an array" }, { status: 400 });
  }

  let stream: ReadableStream<Uint8Array>;
  try {
    stream = await streamYazhiFromSarvam(body.messages, req.signal);
  } catch (err) {
    if (err instanceof UpstreamTimeoutError) {
      return NextResponse.json({ error: "யாழி பதில் தாமதமாகிறது — சிறிது நேரம் கழித்து முயற்சிக்கவும்." }, { status: 504 });
    }
    throw err;
  }
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-cache",
    },
  });
}
