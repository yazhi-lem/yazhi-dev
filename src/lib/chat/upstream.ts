/** Timeouts and safe error reporting for upstream calls to Sarvam. */

/** How long to wait for Sarvam to start answering a chat request. The
    reply itself may stream for longer; only the wait for the response
    headers is capped. */
export const SARVAM_CHAT_TIMEOUT_MS = 30_000;

/** How long the Tamil translation step may take before the original
    prompt is used instead. */
export const SARVAM_TRANSLATE_TIMEOUT_MS = 10_000;

/** Short id that ties a generic error shown to the visitor to the detail
    written to the server log. */
export function newErrorRef(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 8);
}

/** Sarvam did not answer within its timeout. */
export class UpstreamTimeoutError extends Error {
  constructor() {
    super("Sarvam did not answer in time");
    this.name = "UpstreamTimeoutError";
  }
}
