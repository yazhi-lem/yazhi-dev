"use client";
/** Operator admin mode: 15 minutes, entered with a reason, exited in one click.

    Only an operator reaches this component — `ConsoleRail` mounts it inside
    `caller.kind === "operator"`, so a tenant has no disabled control suggesting
    a capability it does not have.

    The state is server truth. `adminMode` arrives on every
    `GET /api/console/session`; A#2 already reports `INACTIVE` once the cookie's
    expiry has passed or `GetAdminMode` says so. Nothing here elevates or
    expires itself: the ticking text only redraws "N min left", the absolute
    `expiresAt` is the fact, and regaining window focus re-reads the session —
    the one moment a stale badge could mislead.

    The token never reaches this file: A#2 keeps it in an httpOnly cookie and
    returns only `{ active, expiresAt, reason }`. We send a reason, never a
    token, and the `x-yazhi-csrf` header is attached by the session client's
    `send()`, not here. */

import { useEffect, useState, type FormEvent } from "react";
import {
  ConsoleRequestError,
  failureHint,
  useConsoleSession,
  type AdminModeStatus,
} from "@/lib/console/session-client";
import { ConsoleIcon } from "./ConsoleIcon";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-primary";
const REASON_MAX = 200;
const FIELD = `min-h-console-tap w-full rounded-console border border-console-outline bg-console-card px-console-sm text-console-body-sm text-console-on-surface ${FOCUS}`;

function minutesLeft(expiresAt: string, now: number): string {
  const left = Date.parse(expiresAt) - now;
  if (!Number.isFinite(left) || left <= 0) return "expired";
  return `${Math.ceil(left / 60000)} min left`;
}

function clockTime(expiresAt: string): string {
  const at = new Date(expiresAt);
  return Number.isNaN(at.getTime()) ? "" : at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export function ConsoleElevation({ adminMode, collapsed = false }: { adminMode: AdminModeStatus; collapsed?: boolean }) {
  const { elevate, exitElevation, reload } = useConsoleSession();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    const onFocus = () => {
      setNow(Date.now());
      void reload();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [reload]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setReason("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof ConsoleRequestError ? failureHint(err) : "That did not work.");
    } finally {
      setBusy(false);
    }
  }

  function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 1 || trimmed.length > REASON_MAX) {
      setError("Give a reason of 200 characters or fewer.");
      return;
    }
    void run(() => elevate(trimmed));
  }

  // A collapsed rail is 72px wide; the panel cannot render, and an operator can expand it.
  if (collapsed) return null;

  if (adminMode.active) {
    const until = clockTime(adminMode.expiresAt);
    return (
      <div className="flex flex-col gap-console-xs rounded-console border border-console-warning-container bg-console-warning-container px-console-sm py-console-sm">
        {/* Announced once per state change; the visible countdown is excluded so a
            minute tick cannot chatter at a screen reader. */}
        <p className="sr-only" role="status">
          Admin mode active{adminMode.reason ? `: ${adminMode.reason}` : ""}
          {until ? `, until ${until}` : ""}
        </p>
        <p aria-hidden="true" className="flex items-center gap-console-sm text-console-label-lg font-semibold text-console-on-warning-container">
          <ConsoleIcon name="lock" size={16} className="shrink-0" />
          Admin mode · {minutesLeft(adminMode.expiresAt, now)}
        </p>
        <p aria-hidden="true" className="text-console-label-md text-console-on-warning-container">
          {adminMode.reason || "No reason recorded"}
          {until ? ` · expires ${until}` : ""}
        </p>
        <button type="button" disabled={busy} onClick={() => void run(exitElevation)}
          className={`min-h-console-tap rounded-console text-console-label-lg font-semibold text-console-on-warning-container disabled:opacity-60 ${FOCUS}`}>
          {busy ? "Exiting…" : "Exit admin mode"}
        </button>
        {error ? <p role="alert" className="text-console-label-md font-semibold text-console-error">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-console-xs">
      <button type="button" aria-expanded={open} aria-controls={open ? "console-admin-form" : undefined}
        onClick={() => {
          setOpen(!open);
          setError(null);
        }}
        className={`flex min-h-console-tap items-center gap-console-sm rounded-console text-console-label-lg font-semibold text-console-primary ${FOCUS}`}>
        <ConsoleIcon name="lock" size={16} className="shrink-0" />
        {open ? "Cancel" : "Enter admin mode"}
      </button>

      {open ? (
        <form id="console-admin-form" onSubmit={enter} className="flex flex-col gap-console-xs">
          <label htmlFor="console-admin-reason" className="text-console-label-lg font-semibold text-console-on-surface-variant">
            Reason for admin mode
          </label>
          <input id="console-admin-reason" name="reason" required maxLength={REASON_MAX} value={reason}
            aria-describedby="console-admin-hint" onChange={(event) => setReason(event.target.value)} className={FIELD} />
          <p id="console-admin-hint" className="text-console-label-md text-console-on-surface-variant">
            {REASON_MAX - reason.length} characters left · the reason is recorded with the mode
          </p>
          <button type="submit" disabled={busy}
            className={`min-h-console-tap rounded-console bg-console-primary px-console-sm text-console-label-lg font-semibold text-console-on-primary disabled:opacity-60 ${FOCUS}`}>
            {busy ? "Entering…" : "Confirm admin mode"}
          </button>
        </form>
      ) : null}

      {error ? <p role="alert" className="text-console-label-md font-semibold text-console-error">{error}</p> : null}
    </div>
  );
}
