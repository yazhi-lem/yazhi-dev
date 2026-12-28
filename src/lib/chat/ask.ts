/** One question to one Yazhi agent through /api/chat — the live path for the
    workspace Ask screens (Guru, Nyaya).

    /api/chat forwards the person's Circle session for these agents (see
    ./bridge.ts `CIRCLE_AGENT_IDS`), so the answer comes from yazhi-api as
    that person, under the `yazhi-dev` Circle app. No env and no React here:
    the screens own state, this owns the call and how its failure reads. */

import { SIGN_IN_REQUIRED_MESSAGE } from "./bridge";

export type AskOutcome =
  | { kind: "answer"; text: string }
  | { kind: "sign-in" }
  | { kind: "error"; message: string };

/** Ask `agentId` one question, streaming text through `onText`.

    Never throws for an API failure: a refusal to run without a session is
    `sign-in` (the screen offers Circle), anything else is `error` with the
    sentence the server sent. An aborted call rethrows the AbortError so the
    caller can drop the turn quietly. */
export async function askAgent({
  agentId,
  question,
  language,
  signal,
  onText,
}: {
  agentId: string;
  question: string;
  /** The language on the Ask screen; /api/chat answers in it when it can. */
  language?: string;
  signal?: AbortSignal;
  onText?: (soFar: string) => void;
}): Promise<AskOutcome> {
  let text = "";
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agentId,
        messages: [{ role: "user", content: question }],
        ...(language ? { language } : {}),
      }),
      signal,
    });
    if (!res.ok || !res.body) {
      const detail = await res.text().catch(() => "");
      let message = detail;
      try {
        message = JSON.parse(detail).error ?? detail;
      } catch {
        // plain-text body
      }
      return outcomeForError(message || `Request failed (${res.status})`);
    }
    await readChatChunks(res.body, (chunk) => {
      text += chunk;
      onText?.(text);
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") throw err;
    return outcomeForError(err instanceof Error ? err.message : String(err));
  }
  if (!text.trim()) return { kind: "error", message: "The answer came back empty. Please try again." };
  return { kind: "answer", text };
}

/** A failure sentence as an outcome: the sign-in refusal is its own kind. */
export function outcomeForError(message: string): AskOutcome {
  return message === SIGN_IN_REQUIRED_MESSAGE ? { kind: "sign-in" } : { kind: "error", message };
}

/** Read /api/chat's NDJSON `ChatChunk` lines (written by ./backend.ts):
    `{text}` is appended, `{error}` throws, `{agent}` and `{done}` carry no
    text. Kept here, beside the writer, rather than borrowed from the Bubble
    runtime, so the contract's two halves live in one directory. */
async function readChatChunks(body: ReadableStream<Uint8Array>, onText: (text: string) => void): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const take = (line: string) => {
    if (!line.trim()) return;
    let chunk: { text?: unknown; error?: unknown };
    try {
      chunk = JSON.parse(line);
    } catch {
      return;
    }
    if (typeof chunk.error === "string" && chunk.error) throw new Error(chunk.error);
    if (typeof chunk.text === "string" && chunk.text) onText(chunk.text);
  };
  let finished = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        finished = true;
        take(buffer + decoder.decode());
        return;
      }
      buffer += decoder.decode(value, { stream: true });
      let index: number;
      while ((index = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 1);
        take(line);
      }
    }
  } finally {
    // An `{error}` line throws mid-stream: let go of the response instead of
    // leaving its body open until the server closes it.
    if (!finished) reader.cancel().catch(() => {});
  }
}
