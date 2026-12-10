"use client";
/** The console rail: brand, the three navigation groups, the footer links and
    the account chip. `ConsoleNavBody` is exported because the mobile drawer
    renders the same body — one navigation, two containers.

    An item with no page yet is text, not a link: it keeps its label and icon
    and says "Soon", so nothing here can 404. Search, the language toggle and
    the workspace switcher are deliberately absent until the slices that wire
    them (M1-S3 / M3-S1); the account carries no workspace name yet, only a
    company id, so the chip shows the person and not an invented workspace. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/ui/LogoMark";
import { useCircleSession } from "@/components/circle/CircleProvider";
import type { CircleState } from "@/lib/circle/useCircle";
import { CONSOLE_FOOTER_NAV, CONSOLE_NAV, isActiveHref, type ConsoleNavItem } from "@/lib/console/nav";
import { ConsoleIcon } from "./ConsoleIcon";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-primary";

function RailItem({ item, active }: { item: ConsoleNavItem; active: boolean }) {
  const icon = <ConsoleIcon name={item.icon} className="shrink-0" />;

  if (!item.ready) {
    return (
      <span className="flex min-h-console-tap items-center gap-console-sm rounded-console px-console-sm text-console-body-sm text-console-on-surface-variant">
        {icon}
        <span className="flex-1 truncate">{item.label}</span>
        <span className="font-console-mono text-console-label-sm">Soon</span>
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-console-tap items-center gap-console-sm rounded-console px-console-sm text-console-body-sm transition-colors duration-150 ease-out ${FOCUS} ${
        active
          ? "bg-console-primary-container font-semibold text-console-on-primary-container"
          : "text-console-on-surface-variant hover:bg-console-subtle hover:text-console-on-surface"
      }`}
    >
      {icon}
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

/** Who is signed in, or why nobody is. Never a placeholder name. */
function Account({
  state,
  signOut,
  reload,
}: {
  state: CircleState;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
}) {
  if (state.status === "loading") {
    return <p className="px-console-sm py-console-sm text-console-body-sm text-console-on-surface-variant">Checking session…</p>;
  }

  if (state.status === "error") {
    return (
      <div className="flex flex-col gap-console-xs px-console-sm py-console-sm">
        <p className="text-console-body-sm font-semibold text-console-on-surface">Session unavailable</p>
        <p className="text-console-label-md text-console-on-surface-variant">{state.message}</p>
        <button type="button" onClick={() => void reload()} className={`flex min-h-console-tap items-center rounded-console px-console-sm text-console-body-sm font-semibold text-console-primary ${FOCUS}`}>Retry</button>
      </div>
    );
  }

  if (state.status === "signed-out") {
    return (
      <div className="flex flex-col gap-console-xs px-console-sm py-console-sm">
        <p className="text-console-body-sm font-semibold text-console-on-surface">Not signed in</p>
        <p className="text-console-label-md text-console-on-surface-variant">Console sign-in arrives with the auth slice.</p>
      </div>
    );
  }

  return (
    <div className="mt-console-sm flex items-center justify-between gap-console-sm border-t border-console-outline-variant px-console-sm pt-console-sm">
      <div className="min-w-0">
        <p className="truncate text-console-body-sm font-semibold text-console-on-surface">{state.account.fullName}</p>
        <p className="truncate text-console-label-md text-console-on-surface-variant">{state.account.email}</p>
      </div>
      <button type="button" onClick={() => void signOut()} className={`shrink-0 rounded-console px-console-sm py-console-xs text-console-label-lg font-semibold text-console-on-surface-variant hover:bg-console-subtle ${FOCUS}`}>Sign out</button>
    </div>
  );
}

/** The navigation itself: groups, footer links, account. Shared by both
    containers so the rail and the drawer cannot drift apart. */
export function ConsoleNavBody() {
  const pathname = usePathname();
  const { state, signOut, reload } = useCircleSession();

  return (
    <>
      <nav aria-label="Console navigation" className="flex flex-1 flex-col gap-console-lg overflow-y-auto p-console-md">
        {CONSOLE_NAV.map((section) => (
          <div key={section.id} className="flex flex-col gap-console-xs">
            <p className="px-console-sm font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">
              {section.eyebrow}
            </p>
            <ul className="flex flex-col gap-console-xs">
              {section.items.map((item) => (
                <li key={item.id}>
                  <RailItem item={item} active={isActiveHref(pathname, item.href)} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex flex-col gap-console-xs border-t border-console-outline-variant p-console-md">
        {CONSOLE_FOOTER_NAV.map((item) => (
          <RailItem key={item.id} item={item} active={isActiveHref(pathname, item.href)} />
        ))}
        <Account state={state} signOut={signOut} reload={reload} />
      </div>
    </>
  );
}

export function ConsoleRail() {
  return (
    <aside className="hidden w-console-rail shrink-0 flex-col border-r border-console-outline-variant bg-console-card lg:flex">
      <div className="flex min-h-console-header items-center gap-console-sm border-b border-console-outline-variant px-console-md">
        <LogoMark size={22} tone="currentColor" className="text-console-primary" />
        <span className="text-console-title-lg font-semibold tracking-tight text-console-on-surface">Yazhi</span>
        <span className="rounded-console-full bg-console-subtle px-console-sm py-console-xs font-console-mono text-console-label-sm text-console-on-surface-variant">
          CONSOLE
        </span>
      </div>
      <ConsoleNavBody />
    </aside>
  );
}
