/** Server-only Sarvam AI chat adapter for the Yazhi Harness.
    Sarvam's Chat Completions endpoint is OpenAI-compatible SSE with one
    difference: auth uses `api-subscription-key` instead of Bearer.

    We re-stream the reply to the browser as the same NDJSON ChatChunk
    lines /api/chat already uses: { text } … { done } or { error }. */

import type { ChatChunk } from "./types";
import { buildYazhiMessages, normalizeHarnessMessages } from "./yazhi-harness";
import { transcribeToTamil } from "./tamil";

const DEFAULT_BASE_URL = "https://api.sarvam.ai";
const DEFAULT_MODEL = "sarvam-105b";

const encoder = new TextEncoder();

function ndjson(chunk: ChatChunk): Uint8Array {
  return encoder.encode(JSON.stringify(chunk) + "\n");
}

function errorStream(message: string): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(ndjson({ error: message }));
      controller.close();
    },
  });
}

/** Remove <think>…</think> spans even when the tags arrive split across
    chunks, so reasoning text never leaks into the visible reply. */
function createThinkFilter() {
  let inside = false;
  let pending = "";
  const OPEN = "<think>";
  const CLOSE = "</think>";

  const keepPartial = (text: string, tag: string): string => {
    for (let n = Math.min(tag.length - 1, text.length); n > 0; n -= 1) {
      if (tag.startsWith(text.slice(-n))) return text.slice(-n);
    }
    return "";
  };

  return {
    push(chunk: string): string {
      let text = pending + chunk;
      pending = "";
      let out = "";
      while (text) {
        if (inside) {
          const end = text.indexOf(CLOSE);
          if (end < 0) {
            pending = keepPartial(text, CLOSE);
            return out;
          }
          text = text.slice(end + CLOSE.length);
          inside = false;
        } else {
          const start = text.indexOf(OPEN);
          if (start < 0) {
            const partial = keepPartial(text, OPEN);
            out += text.slice(0, text.length - partial.length);
            pending = partial;
            return out;
          }
          out += text.slice(0, start);
          text = text.slice(start + OPEN.length);
          inside = true;
        }
      }
      return out;
    },
    flush(): string {
      const rest = inside ? "" : pending;
      pending = "";
      return rest;
    },
  };
}

/** Stream a Yazhi-harness completion from Sarvam. Throws never cross the
    route boundary: configuration and upstream failures become an NDJSON
    error chunk the client can show visibly. */
export async function streamYazhiFromSarvam(input: unknown): Promise<ReadableStream<Uint8Array>> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    return errorStream(
      "யாழி இன்னும் சார்வம் API-க்கு இணைக்கப்படவில்லை — சூழல் மாறியில் SARVAM_API_KEY அமைக்கவும்.",
    );
  }

  const history = normalizeHarnessMessages(input);
  if (!history.length) return errorStream("செய்தி தேவை.");

  // bring a Latin-script prompt into Tamil before the model sees it
  const last = history[history.length - 1];
  if (last.role === "user") {
    const tamil = await transcribeToTamil(last.content);
    if (tamil !== last.content) history[history.length - 1] = { ...last, content: tamil };
  }

  const baseUrl = (process.env.SARVAM_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const model = process.env.SARVAM_MODEL?.trim() || DEFAULT_MODEL;
  const reasoningEffort = process.env.SARVAM_REASONING_EFFORT?.trim() || "low";

  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model,
        messages: buildYazhiMessages(history),
        stream: true,
        temperature: 0.4,
        max_tokens: 4096,
        reasoning_effort: reasoningEffort,
      }),
    });
  } catch {
    return errorStream("யாழி சார்வம் API-யை அணுக முடியவில்லை — சிறிது நேரம் கழித்து முயற்சிக்கவும்.");
  }

  if (!upstream.ok || !upstream.body) {
    const detail = (await upstream.text().catch(() => "")).slice(0, 240);
    return errorStream(
      `சார்வம் API பிழை (${upstream.status}) — ${detail || upstream.statusText || "தெரியாத பிழை"}`,
    );
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  const think = createThinkFilter();
  let pendingSse = "";

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      let emitted = false;
      const sendText = (text: string) => {
        const clean = think.push(text);
        if (clean) {
          controller.enqueue(ndjson({ text: clean }));
          emitted = true;
        }
      };

      for (;;) {
        let result: ReadableStreamReadResult<Uint8Array>;
        try {
          result = await reader.read();
        } catch {
          controller.enqueue(ndjson({ error: "சார்வம் API-யின் பதில் துண்டிக்கப்பட்டது." }));
          controller.close();
          return;
        }

        if (result.done) {
          const tail = think.flush();
          if (tail) controller.enqueue(ndjson({ text: tail }));
          controller.enqueue(ndjson({ done: true }));
          controller.close();
          return;
        }

        const sse = pendingSse + decoder.decode(result.value, { stream: true });
        const lines = sse.split("\n");
        pendingSse = lines.pop() ?? "";
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;
          if (payload === "[DONE]") {
            const tail = think.flush();
            if (tail) controller.enqueue(ndjson({ text: tail }));
            controller.enqueue(ndjson({ done: true }));
            reader.cancel().catch(() => {});
            controller.close();
            return;
          }
          try {
            const parsed = JSON.parse(payload) as {
              choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[];
            };
            const choice = parsed.choices?.[0];
            const content = choice?.delta?.content;
            if (typeof content === "string" && content) sendText(content);
            if (choice?.finish_reason && choice.finish_reason !== "stop") {
              // finish_reason other than stop is still followed by [DONE];
              // keep reading for the final frame.
            }
          } catch {
            // heartbeat or partial frame
          }
        }
        if (emitted) return;
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
}
