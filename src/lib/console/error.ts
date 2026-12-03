/** The one typed failure for `/api/console/*`. A leaf: no `@grpc/grpc-js`, so
    it stays safe in a route, a test or a future client. */
import type { ConsoleErrorBody, ConsoleErrorCode } from "./contract";

/** gRPC status numbers, copied so this file imports no runtime from
    `@grpc/grpc-js` (`grpc.status` is the same table). */
const GRPC = {
  INVALID_ARGUMENT: 3,
  DEADLINE_EXCEEDED: 4,
  NOT_FOUND: 5,
  ALREADY_EXISTS: 6,
  PERMISSION_DENIED: 7,
  RESOURCE_EXHAUSTED: 8,
  INTERNAL: 13,
  UNAVAILABLE: 14,
  UNAUTHENTICATED: 16,
} as const;

export class ConsoleError extends Error {
  readonly status: number;
  readonly code: ConsoleErrorCode;
  readonly hint?: string;
  constructor(status: number, code: ConsoleErrorCode, message: string, hint?: string) {
    super(message);
    this.name = "ConsoleError";
    this.status = status;
    this.code = code;
    this.hint = hint;
  }

  /** 429 / 503 are worth retrying; a write is never retried automatically. */
  get retryable(): boolean {
    return this.status === 429 || this.status === 503;
  }
}

export function errorBody(err: ConsoleError): ConsoleErrorBody {
  return { code: err.code, message: err.message, ...(err.hint ? { hint: err.hint } : {}) };
}
function codeOf(err: unknown): number | undefined {
  const code = err && typeof err === "object" ? (err as { code?: unknown }).code : undefined;
  const n = typeof code === "string" ? Number(code) : code;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}

function detailsOf(err: unknown): string {
  const d = err && typeof err === "object" ? (err as { details?: unknown }).details : undefined;
  return typeof d === "string" ? d.trim() : "";
}

const STATUS: Record<number, [number, ConsoleErrorCode, string]> = {
  [GRPC.INVALID_ARGUMENT]: [400, "invalid_argument", "Check the request and try again."],
  [GRPC.DEADLINE_EXCEEDED]: [503, "upstream_unavailable", "yazhi-api did not answer in time."],
  [GRPC.NOT_FOUND]: [404, "not_found", "Not found."],
  [GRPC.ALREADY_EXISTS]: [409, "conflict", "That already exists."],
  [GRPC.PERMISSION_DENIED]: [403, "forbidden", "Your credential is not allowed to do that."],
  [GRPC.RESOURCE_EXHAUSTED]: [429, "rate_limited", "Too many requests — wait and try again."],
  [GRPC.INTERNAL]: [502, "internal", "yazhi-api failed. Try again shortly."],
  [GRPC.UNAVAILABLE]: [503, "upstream_unavailable", "yazhi-api is unreachable right now."],
  [GRPC.UNAUTHENTICATED]: [401, "unauthenticated", "Sign in again."],
};

/** A ConsoleError passes through; a gRPC failure maps by status; anything
    else is a 502. 4xx details can be shown; 5xx details stay on the server. */
export function toConsoleError(err: unknown): ConsoleError {
  if (err instanceof ConsoleError) return err;
  const mapped = STATUS[codeOf(err) ?? -1];
  if (!mapped) return new ConsoleError(502, "internal", "The Console request failed.");
  const [status, code, message] = mapped;
  const detail = status < 500 ? detailsOf(err) : "";
  return new ConsoleError(status, code, message, detail && detail.length <= 200 ? detail : undefined);
}
