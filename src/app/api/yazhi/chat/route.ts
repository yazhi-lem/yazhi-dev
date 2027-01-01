import { NextRequest, NextResponse } from "next/server";
import { sameOrigin } from "@/lib/http/same-origin";
import { streamYazhiFromSarvam } from "@/lib/chat/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;

async function readBoundedText(req: NextRequest, limit: number): Promise<string | null> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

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

  let body: { messages?: unknown };
  try {
    body = JSON.parse(rawBody) as { messages?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!Array.isArray(body.messages)) {
    return NextResponse.json({ error: "messages must be an array" }, { status: 400 });
  }

  const stream = await streamYazhiFromSarvam(body.messages);
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-cache",
    },
  });
}
