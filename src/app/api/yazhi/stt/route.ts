import { NextRequest, NextResponse } from "next/server";
import { sameOrigin } from "@/lib/http/same-origin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL_ID = "TelegramMessenger/TinyASR";
const MAX_AUDIO_BYTES = 12 * 1024 * 1024;

/** POST audio (multipart "audio" or raw body) → { text } using TinyASR
    on Hugging Face Inference. Set HF_TOKEN (or HUGGINGFACE_API_KEY) and,
    if you self-host it, TINYASR_ENDPOINT. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }

  let bytes: ArrayBuffer;
  let contentType = req.headers.get("content-type") || "audio/webm";
  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const audio = form.get("audio");
      if (!(audio instanceof File)) {
        return NextResponse.json({ error: "audio file is required" }, { status: 400 });
      }
      if (audio.size > MAX_AUDIO_BYTES) {
        return NextResponse.json({ error: "Audio too large" }, { status: 413 });
      }
      bytes = await audio.arrayBuffer();
      contentType = audio.type || "audio/webm";
    } else {
      bytes = await req.arrayBuffer();
      if (bytes.byteLength > MAX_AUDIO_BYTES) {
        return NextResponse.json({ error: "Audio too large" }, { status: 413 });
      }
    }
  } catch {
    return NextResponse.json({ error: "Invalid audio body" }, { status: 400 });
  }
  if (!bytes.byteLength) {
    return NextResponse.json({ error: "Empty audio" }, { status: 400 });
  }

  const endpoint =
    process.env.TINYASR_ENDPOINT?.trim() ||
    `https://router.huggingface.co/hf-inference/models/${MODEL_ID}`;
  const token =
    process.env.HF_TOKEN?.trim() ||
    process.env.HUGGINGFACE_API_KEY?.trim() ||
    process.env.HUGGING_FACE_HUB_TOKEN?.trim();

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": contentType,
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: bytes,
    });
    const raw = await upstream.text();
    if (!upstream.ok) {
      let detail = raw.slice(0, 240);
      try {
        const parsed = JSON.parse(raw) as { error?: string };
        if (parsed.error) detail = parsed.error;
      } catch {
        // keep raw text
      }
      return NextResponse.json(
        { error: `TinyASR (${upstream.status}): ${detail || upstream.statusText}` },
        { status: 502 },
      );
    }
    const data = JSON.parse(raw) as { text?: string } | { text?: string }[];
    const text = Array.isArray(data) ? data[0]?.text : data.text;
    return NextResponse.json(
      { text: typeof text === "string" ? text.trim() : "" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "TinyASR is unreachable right now." }, { status: 502 });
  }
}
