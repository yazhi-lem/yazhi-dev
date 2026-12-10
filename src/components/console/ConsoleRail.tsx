"use client";
/** The console rail: brand, the three navigation groups, the footer links, the
    account chip and — for an operator — admin mode. `ConsoleNavBody` is
    exported because the mobile drawer renders the same body: one navigation,
    two containers.

    An item with no page yet is text, not a link: it keeps its label and icon
    and says "Soon", so nothing here can 404. Search and the language toggle
    stay absent until the slices that wire them (M1-S4 / M3-S1).

    Signing out is one round trip: `DELETE /api/console/session` (CSRF header
    included by the session client) and then the sign-in route with the
    `signedOut` flag, so the screen that says "you have been signed out" is the
    one that can sign you back in. */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/ui/LogoMark";
import { CONSOLE_FOOTER_NAV, CONSOLE_NAV, isActiveHref, type ConsoleNavItem } from "@/lib/console/nav";
import { useConsoleSession, type ConsoleSessionState } from "@/lib/console/session-client";
import { ConsoleElevation } from "./ConsoleElevation";
import { ConsoleIcon } from "./ConsoleIcon";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-primary";

function RailItem({ item, active, collapsed }: { item: ConsoleNavItem; active: boolean; collapsed: boolean }) {
  const icon = <ConsoleIcon name={item.icon} className="shrink-0" />;
  // Collapsed keeps the label for assistive tech and titles it for pointer users.
  const label = collapsed ? "sr-only" : "truncate";
  const shape = collapsed ? "justify-center px-0" : "gap-console-sm px-console-sm";

  if (!item.ready) {
    return (
      <span title={collapsed ? item.label : undefined} className={`flex min-h-console-tap items-center rounded-console text-console-body-sm text-console-on-surface-variant ${shape}`}>
        {icon}
        <span className={`flex-1 ${label}`}>{item.label}</span>
        <span className={collapsed ? "sr-only" : "font-console-mono text-console-label-sm"}>Soon</span>
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={`flex min-h-console-tap items-center rounded-console text-console-body-sm transition-colors duration-150 ease-out motion-reduce:transition-none ${FOCUS} ${
        active
          ? "bg-console-primary-container font-semibold text-console-on-primary-container"
          : "text-console-on-surface-variant hover:bg-console-surface hover:text-console-on-surface"
      } ${shape}`}
    >
      {icon}
      <span className={label}>{item.label}</span>
    </Link>
  );
}

/** Who is signed in, or why nobody is. Never a placeholder name. */
function Account({ state, onSignOut, onRetry, collapsed }: {
  state: ConsoleSessionState;
  onSignOut: () => void;
  onRetry: () => void;
  collapsed: boolean;
}) {
  const note = "flex flex-col gap-console-xs px-console-sm py-console-sm";
  const lead = "text-console-body-sm font-semibold text-console-on-surface";
  const sub = "text-console-label-md text-console-on-surface-variant";

  if (state.status === "loading") return <p className={`${note} ${sub}`}>Checking session…</p>;

  if (state.status === "error") {
    return (
      <div className={note}>
        <p className={lead}>Session unavailable</p>
        <p className={sub}>{state.message}</p>
        <button type="button" onClick={onRetry} className={`flex min-h-console-tap items-center rounded-console text-console-body-sm font-semibold text-console-primary ${FOCUS}`}>Retry</button>
      </div>
    );
  }

  if (state.status === "signed-out") {
    return (
      <div className={note}>
        <p className={lead}>Not signed in</p>
        <p className={sub}>{state.configured ? "Sign in to reach your workspace." : "No yazhi-api is configured for this build."}</p>
        <Link href="/console/login" className={`flex min-h-console-tap items-center rounded-console text-console-body-sm font-semibold text-console-primary ${FOCUS}`}>Sign in</Link>
      </div>
    );
  }

  const { caller } = state;
  return (
    <div className="mt-console-sm flex flex-col gap-console-sm border-t border-console-outline-variant px-console-sm pt-console-sm">
      <div className="flex items-center justify-between gap-console-sm">
        <div className={collapsed ? "sr-only" : "min-w-0"}>
          <p className={`truncate ${lead}`}>{caller.kind === "operator" ? "Platform operator" : caller.account.fullName}</p>
          <p className={`truncate ${sub}`}>{caller.kind === "operator" ? "Signed in with a platform key" : caller.account.email}</p>
        </div>
        <button type="button" onClick={onSignOut} className={`shrink-0 min-h-console-tap rounded-console px-console-sm text-console-label-lg font-semibold text-console-on-surface-variant hover:bg-console-surface ${FOCUS}`}>Sign out</button>
      </div>
      {/* Elevation exists only for an operator: a tenant cannot enter it, so no
          disabled control is drawn for one. */}
      {/* A 72px rail cannot hold the elevation panel; an operator expands the rail to reach it. */}
      {caller.kind === "operator" ? <ConsoleElevation adminMode={caller.adminMode} collapsed={collapsed} /> : null}
    </div>
  );
}

/** The navigation itself: groups, footer links, account. Shared by both
    containers so the rail and the drawer cannot drift apart. */
export function ConsoleNavBody({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, signOut, reload } = useConsoleSession();

  async function leave() {
    try {
      await signOut();
    } finally {
      router.push("/console/login?signedOut=1");
    }
  }

  return (
    <>
      <nav aria-label="Console navigation" className="flex flex-1 flex-col gap-console-lg overflow-y-auto p-console-md">
        {CONSOLE_NAV.map((section) => (
          <div key={section.id} className="flex flex-col gap-console-xs">
            <p className={collapsed ? "sr-only" : "px-console-sm font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant"}>
              {section.eyebrow}
            </p>
            <ul className="flex flex-col gap-console-xs">
              {section.items.map((item) => (
                <li key={item.id}>
                  <RailItem item={item} active={isActiveHref(pathname, item.href)} collapsed={collapsed} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex flex-col gap-console-xs border-t border-console-outline-variant p-console-md">
        {CONSOLE_FOOTER_NAV.map((item) => (
          <RailItem key={item.id} item={item} active={isActiveHref(pathname, item.href)} collapsed={collapsed} />
        ))}
        <Account state={state} onSignOut={() => void leave()} onRetry={() => void reload()} collapsed={collapsed} />
      </div>
    </>
  );
}

export function ConsoleRail() {
  // Desktop-only rail width. The 390px drawer is a separate overlay with its own
  // trigger, so this state never reaches it and the drawer always shows labels.
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      id="app-rail"
      className={`hidden shrink-0 flex-col border-r border-console-outline-variant bg-console-card transition-all duration-200 ease-out motion-reduce:transition-none lg:flex ${
        collapsed ? "w-console-rail-collapsed" : "w-console-rail"
      }`}
    >
      <div className="flex min-h-console-header items-center gap-console-sm border-b border-console-outline-variant px-console-md">
        <LogoMark size={22} tone="currentColor" className="text-console-primary" />
        <span className={collapsed ? "sr-only" : "text-console-title-lg font-semibold tracking-tight text-console-on-surface"}>Yazhi</span>
        <span className={collapsed ? "sr-only" : "rounded-console-full bg-console-subtle px-console-sm py-console-xs font-console-mono text-console-label-sm text-console-on-subtle"}>
          CONSOLE
        </span>
      </div>
      <div className="border-b border-console-outline-variant px-console-md py-console-sm">
        <button type="button" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-controls="app-rail"
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          className={`flex min-h-console-tap w-full items-center justify-center rounded-console text-console-on-surface-variant hover:bg-console-surface hover:text-console-on-surface ${FOCUS}`}>
          <ConsoleIcon name={collapsed ? "deeper" : "back"} className="shrink-0" />
        </button>
      </div>
      <ConsoleNavBody collapsed={collapsed} />
    </aside>
  );
}
