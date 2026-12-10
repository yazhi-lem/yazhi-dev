"use client";
/** The sign-in screen — one card, everything in it.

    Stitch keeps the brand in a page header and the whole form in a single
    `liquid-panel`; we put the brand lockup inside that one card instead, because
    `/console/login` renders outside the console shell and a second brand bar
    above a card that already carries it would read as two headers.

    Two modes, because `POST /api/console/session` accepts two kinds: a workspace
    account (email + password) and an operator platform key. The switch is a
    segmented pill track — two pressed buttons in one `--console-subtle` runnel,
    not a tablist, because there are no panels to manage, only fields.

    Nothing is prefilled or remembered: no demo email, no demo password, no
    `autoComplete` on the key, and the key is cleared after every attempt.
    Errors read per A#2 code (`failureHint`), so "wrong password", "not
    configured" and "the session changed" never share one sentence.

    Out of scope on purpose: forgot-password, email verification, Google,
    account creation, and the language and theme toggles. */

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Card, FOCUS } from "@/components/console/console-ui";
import { LogoMark } from "@/components/ui/LogoMark";
import { ConsoleRequestError, failureHint, useConsoleSession } from "@/lib/console/session-client";

const FIELD = `min-h-console-tap w-full rounded-console border border-console-outline bg-console-card px-console-sm text-console-body-md text-console-on-surface ${FOCUS}`;
const LABEL = "text-console-label-lg font-semibold text-console-on-surface";
const ALERT = "rounded-console-md px-console-md py-console-sm text-console-body-sm";

type Mode = "account" | "key";

export function ConsoleLogin({ signedOut = false }: { signedOut?: boolean }) {
  const { state, signInPassword, signInKey } = useConsoleSession();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("account");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signedIn = state.status === "signed-in";
  useEffect(() => { if (signedIn) router.replace("/console"); }, [signedIn, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "key") await signInKey(apiKey.trim());
      else await signInPassword(email.trim(), password);
    } catch (err) {
      setApiKey("");
      setError(err instanceof ConsoleRequestError ? failureHint(err) : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  const unconfigured = state.status === "signed-out" && !state.configured;
  const shown = error ?? (state.status === "error" ? failureHint(state) : null);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-console-page py-console-section">
      <Card>
        <div className="flex items-center gap-console-sm">
          <LogoMark size={22} tone="currentColor" className="text-console-primary" />
          <span className="text-console-title-lg font-semibold tracking-tight text-console-on-surface">Yazhi</span>
          <span className="rounded-console-full bg-console-subtle px-console-sm py-console-xs font-console-mono text-console-label-sm text-console-on-subtle">CONSOLE</span>
        </div>

        <div className="flex flex-col gap-console-xs">
          <h1 className="text-console-display-lg-sm font-bold text-console-on-surface">Welcome back.</h1>
          <p className="text-console-body-md text-console-on-surface-variant">Sign in to continue to your Yazhi workspace.</p>
        </div>

        {signedOut ? (
          <p role="status" className={`${ALERT} border border-console-banner-border bg-console-banner text-console-on-banner`}>You have been signed out.</p>
        ) : null}
        {unconfigured ? (
          <p role="alert" className={`${ALERT} border border-console-warning-container bg-console-warning-container text-console-on-warning-container`}>
            This deployment has no yazhi-api connected, so no sign-in can succeed here.
          </p>
        ) : null}

        <div role="group" aria-label="Sign-in method" className="flex gap-console-xs rounded-console-full bg-console-subtle p-console-xs">
          {(["account", "key"] as const).map((value) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => { setMode(value); setError(null); }}
              className={`flex-1 min-h-console-tap rounded-console-full px-console-md text-console-body-sm font-semibold transition-colors duration-150 ease-out motion-reduce:transition-none ${FOCUS} ${mode === value ? "bg-console-card text-console-on-surface" : "text-console-on-subtle hover:text-console-on-surface"}`}>
              {value === "account" ? "Workspace account" : "Platform key"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-console-sm">
          {mode === "account" ? (
            <>
              <label htmlFor="console-email" className={LABEL}>Email</label>
              <input id="console-email" name="email" type="email" required autoComplete="email" value={email}
                onChange={(event) => setEmail(event.target.value)} placeholder="you@company.in" className={FIELD} />
              <label htmlFor="console-password" className={LABEL}>Password</label>
              <input id="console-password" name="password" type="password" required autoComplete="current-password" value={password}
                onChange={(event) => setPassword(event.target.value)} className={FIELD} />
            </>
          ) : (
            <>
              <label htmlFor="console-key" className={LABEL}>Platform key</label>
              <input id="console-key" name="apiKey" type="password" required autoComplete="off" spellCheck={false} value={apiKey}
                aria-describedby="console-key-hint" onChange={(event) => setApiKey(event.target.value)} className={FIELD} />
              <p id="console-key-hint" className="text-console-label-md text-console-on-surface-variant">Sent once to sign a session cookie. It is never stored in this browser.</p>
            </>
          )}

          {shown ? <p role="alert" className="text-console-body-sm font-semibold text-console-error">{shown}</p> : null}
          <button type="submit" disabled={busy}
            className={`w-full min-h-console-tap rounded-console-full bg-console-primary px-console-md text-console-body-md font-semibold text-console-on-primary disabled:opacity-60 ${FOCUS}`}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </Card>
    </main>
  );
}
