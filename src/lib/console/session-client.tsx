"use client";
/** The console's session, in the browser. One `GET /api/console/session` per
    page tree; every control reads the same state.

    The contract belongs to A#2, which is not on this branch yet, so the shapes
    here mirror it exactly and `scripts/console-auth.test.mjs` pins the error
    codes. When #70 merges, import `ConsoleCaller` / `ConsoleErrorCode` from
    `@/lib/console/contract` and delete the mirror.

    Nothing secret is kept anywhere but React state: no localStorage, no
    sessionStorage, no document.cookie. The cookies are httpOnly; the key is
    posted once and cleared. Every mutation sends `x-yazhi-csrf`; a `cross_site`
    rejection means the token rotated, so we re-read once and let the caller
    retry. */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CircleAccount } from "@/lib/circle/types";

export type ConsoleErrorCode =
  | "not_configured" | "upstream_unavailable" | "unauthenticated" | "forbidden" | "cross_site" | "not_elevated"
  | "not_found" | "conflict" | "rate_limited" | "invalid_argument" | "internal";

export interface AdminModeStatus { active: boolean; expiresAt: string; reason: string }

export type ConsoleCaller =
  | { kind: "operator"; capabilities: ["platform.admin"]; account: null; adminMode: AdminModeStatus }
  | { kind: "tenant"; capabilities: ["tenant.member"]; account: CircleAccount; adminMode: null };

export type ConsoleSessionState =
  | { status: "loading" }
  | { status: "signed-out"; configured: boolean }
  | { status: "signed-in"; caller: ConsoleCaller }
  | { status: "error"; code: ConsoleErrorCode; message: string };

export interface ConsoleFailure { code: ConsoleErrorCode; message: string }

type SessionBody =
  | { ok: true; signedIn: boolean; caller: ConsoleCaller | null; csrfToken: string; configured: boolean }
  | { ok: false; error?: { code?: ConsoleErrorCode; message?: string } };

const CSRF_HEADER = "x-yazhi-csrf";

/** A code-based failure the UI can say something specific about. */
export class ConsoleRequestError extends Error {
  readonly code: ConsoleErrorCode;
  constructor(code: ConsoleErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

interface ConsoleSession {
  state: ConsoleSessionState;
  reload: () => Promise<void>;
  signInPassword: (email: string, password: string) => Promise<void>;
  signInKey: (apiKey: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Enter the 15-minute admin mode. The reason is the record A#2 keeps. */
  elevate: (reason: string) => Promise<void>;
  /** Leave it and forget the server-side token. */
  exitElevation: () => Promise<void>;
}

const Ctx = createContext<ConsoleSession | null>(null);

/** The message to show. A#2 already sends a human `message` per code, so we
    only add words where the server's would be too generic to act on. */
export const failureHint = (error: ConsoleFailure): string => {
  if (error.code === "cross_site") return "Your session changed. Try again.";
  // A non-admin operator key verifies but cannot elevate; say so, or the person
  // reads a generic refusal and tries again.
  if (error.code === "forbidden") return "This key cannot enter admin mode.";
  if (error.code === "not_elevated") return "Admin mode has expired. Enter it again.";
  return error.message;
};

/** Read a failure body as a coded error, or keep the code we had. */
function unwrap(body: SessionBody | null, fallback: ConsoleErrorCode = "internal"): SessionBody & { ok: true } {
  if (!body) throw new ConsoleRequestError(fallback, "The console returned no answer.");
  if (!body.ok) throw new ConsoleRequestError(body.error?.code ?? fallback, body.error?.message ?? "Request failed.");
  return body;
}

export function ConsoleSessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConsoleSessionState>({ status: "loading" });
  const [csrf, setCsrf] = useState("");

  const read = useCallback(async (): Promise<void> => {
    try {
      const res = await fetch("/api/console/session", { cache: "no-store" });
      const body = unwrap((await res.json().catch(() => null)) as SessionBody | null);
      setCsrf(body.csrfToken);
      setState(body.signedIn && body.caller
        ? { status: "signed-in", caller: body.caller }
        : { status: "signed-out", configured: body.configured });
    } catch (err) {
      const failure = err instanceof ConsoleRequestError
        ? err : new ConsoleRequestError("upstream_unavailable", err instanceof Error ? err.message : "Couldn't reach the console.");
      setState({ status: "error", code: failure.code, message: failure.message });
    }
  }, []);

  // Deferred a tick so the first client render matches the server's HTML.
  useEffect(() => { queueMicrotask(() => void read()); }, [read]);

  /** Mutating calls. On `cross_site` the CSRF token rotated: re-read once. */
  const send = useCallback(async (path: string, method: "POST" | "DELETE", payload?: unknown): Promise<void> => {
    const call = () => fetch(path, {
      method,
      cache: "no-store",
      headers: payload === undefined ? { [CSRF_HEADER]: csrf } : { [CSRF_HEADER]: csrf, "Content-Type": "application/json" },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    let res = await call();
    if (res.status === 403) {
      const first = (await res.clone().json().catch(() => null)) as SessionBody | null;
      if (!first?.ok && first?.error?.code === "cross_site") {
        await read();
        res = await call();
      }
    }
    unwrap((await res.json().catch(() => null)) as SessionBody | null);
    await read();
  }, [csrf, read]);

  const value = useMemo<ConsoleSession>(() => ({
    state,
    reload: read,
    signInPassword: (email, password) => send("/api/console/session", "POST", { kind: "password", email, password }),
    signInKey: (apiKey) => send("/api/console/session", "POST", { kind: "key", apiKey }),
    signOut: () => send("/api/console/session", "DELETE"),
    elevate: (reason) => send("/api/console/session/elevate", "POST", { reason }),
    exitElevation: () => send("/api/console/session/elevate", "DELETE"),
  }), [state, read, send]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useConsoleSession(): ConsoleSession {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useConsoleSession must be used inside <ConsoleSessionProvider>");
  return ctx;
}
