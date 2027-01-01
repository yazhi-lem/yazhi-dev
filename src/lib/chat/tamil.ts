/** Server-only: bring a user's prompt into Tamil before it reaches the model.
    Pure Tamil-script prompts pass through untouched. Latin-script input —
    English or Tanglish — is sent to Sarvam's translate endpoint with auto
    source detection and Tamil as the target. Failures never block the chat:
    the original text is returned and the harness still replies in Tamil.
    The call gives up after SARVAM_TRANSLATE_TIMEOUT_MS, or when the
    caller's signal aborts; the caller can then answer 504 or carry on
    with the original text. */

import { SARVAM_TRANSLATE_TIMEOUT_MS, UpstreamTimeoutError } from "./upstream";

const DEFAULT_BASE_URL = "https://api.sarvam.ai";

export function needsTamilTranscription(text: string): boolean {
  return /[A-Za-z]/.test(text);
}

export async function transcribeToTamil(input: string, signal?: AbortSignal): Promise<string> {
  const text = input.trim();
  if (!text || !needsTamilTranscription(text)) return input;

  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) return input;

  const baseUrl = (process.env.SARVAM_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const timeout = new AbortController();
  const timer = setTimeout(
    () => timeout.abort(new DOMException("Sarvam timed out", "TimeoutError")),
    SARVAM_TRANSLATE_TIMEOUT_MS,
  );
  try {
    const res = await fetch(`${baseUrl}/translate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      signal: signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal,
      body: JSON.stringify({
        input: text,
        source_language_code: "auto",
        target_language_code: "ta-IN",
      }),
    });
    if (!res.ok) return input;
    const data = (await res.json()) as { translated_text?: string };
    const tamil = data.translated_text?.trim();
    return tamil || input;
  } catch {
    if (timeout.signal.aborted) throw new UpstreamTimeoutError();
    return input;
  } finally {
    clearTimeout(timer);
  }
}
