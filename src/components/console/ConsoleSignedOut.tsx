"use client";
/** The console's session gate: it renders its children once a console session
    resolves to a caller, and otherwise says exactly which state the session is
    in.

    A page cannot know this on the server — the session lives in httpOnly
    cookies only `/api/console/session` may read or rotate — so the gate is
    client-side and reads the one `ConsoleSessionProvider` the layout mounts,
    not a second fetch.

    The refusals are deliberately distinct: "not signed in", "this deployment
    has no yazhi-api configured" and "the session call failed" are different
    problems, and one friendly notice for all three is how a backend failure
    gets hidden. Signed out now has a destination — `/console/login`. */

import Link from "next/link";
import type { ReactNode } from "react";
import { useConsoleSession } from "@/lib/console/session-client";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-primary";

function Panel({ eyebrow, title, children, action }: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="mx-auto flex w-full max-w-prose flex-col gap-console-sm rounded-console-md border border-console-outline-variant bg-console-card p-console-lg">
      <p className="font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">{eyebrow}</p>
      <h1 className="text-console-headline-md font-bold text-console-on-surface">{title}</h1>
      <p className="text-console-body-md text-console-on-surface-variant">{children}</p>
      {action}
    </section>
  );
}

export function ConsoleSignedOut({ children }: { children?: ReactNode }) {
  const { state, reload } = useConsoleSession();

  if (state.status === "signed-in") return <>{children}</>;

  if (state.status === "loading") {
    return <Panel eyebrow="SESSION" title="Checking your session">This takes a moment; everything here needs an account.</Panel>;
  }

  if (state.status === "error") {
    return (
      <Panel
        eyebrow="SESSION"
        title="Session unavailable"
        action={
          <button type="button" onClick={() => void reload()} className={`mt-console-xs w-fit min-h-console-tap rounded-console bg-console-primary px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-primary ${FOCUS}`}>
            Try again
          </button>
        }
      >
        {state.message}
      </Panel>
    );
  }

  if (!state.configured) {
    return (
      <Panel eyebrow="NOT CONFIGURED" title="This deployment has no API connected">
        Yazhi Console reads workspaces, keys and usage from yazhi-api. No address is configured for this
        build, so there is nothing to show — and nothing is guessed in its place.
      </Panel>
    );
  }

  return (
    <Panel
      eyebrow="SIGNED OUT"
      title="You are signed out"
      action={
        <Link href="/console/login" className={`mt-console-xs w-fit min-h-console-tap rounded-console bg-console-primary px-console-md py-console-sm text-console-body-sm font-semibold text-console-on-primary ${FOCUS}`}>
          Sign in
        </Link>
      }
    >
      Sign in with your workspace account or an operator platform key to reach this page.
    </Panel>
  );
}
