import { NextRequest, NextResponse } from "next/server";
import { getAgent } from "@/lib/chat/agents";
import { streamFromBackend } from "@/lib/chat/backend";
import { streamYazhiFromSarvam } from "@/lib/chat/sarvam";
import { UpstreamTimeoutError } from "@/lib/chat/upstream";
import { isJsonObject, readBoundedText } from "@/lib/http/json-body";
import { sameOrigin } from "@/lib/http/same-origin";
import type { ChatRequest } from "@/lib/chat/types";
import { LOCALE_COOKIE, readLocaleFromCookies } from "@/lib/locale-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CHAT_BODY_BYTES = 64 * 1024;
const MAX_TURNS = 40;
const MAX_TURN_CHARS = 8000;

/** Streams a chat completion from the yazhi-api backend as NDJSON lines
    (ChatChunk). The system prompt for the agent is added here, server-side,
    so the client never needs to know persona details. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }

  const rawBody = await readBoundedText(req, MAX_CHAT_BODY_BYTES);
  if (rawBody === null) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!isJsonObject(parsed)) {
    return NextResponse.json({ error: "JSON body must be an object" }, { status: 400 });
  }
  const body = parsed as unknown as ChatRequest;

  const agent = getAgent(body.agentId);
  if (!agent) {
    return NextResponse.json({ error: `Unknown agent: ${body.agentId}` }, { status: 400 });
  }
  if (!Array.isArray(body.messages)) {
    return NextResponse.json({ error: "messages must be an array" }, { status: 400 });
  }
  const safeMessages = body.messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_TURN_CHARS) }));

  // Only a language the user chose: no cookie means no preference, and the
  // API never infers Tamil from an English default (contract §2.3).
  const localeCookie = req.cookies.get(LOCALE_COOKIE)?.value;
  const language = localeCookie ? readLocaleFromCookies(localeCookie) : undefined;

  let stream: ReadableStream<Uint8Array>;
  try {
    stream = process.env.YAZHI_API_URL
      ? await streamFromBackend({ agent, messages: safeMessages, language })
      : await streamYazhiFromSarvam(safeMessages, req.signal);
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
