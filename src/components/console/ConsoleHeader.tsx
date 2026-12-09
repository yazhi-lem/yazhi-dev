"use client";
/** The console header: the drawer trigger, the brand on narrow screens, and
    the breadcrumb on wide ones.

    There is no search field and no language toggle here — they arrive with
    the slices that wire them (M1-S3 / M3-S1), and an inert control is worse
    than a missing one. The breadcrumb reads `Console / <page>`: yazhi-api's
    account carries a company id but no workspace name, so naming a workspace
    here would be inventing one. */

import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/ui/LogoMark";
import { labelForPath } from "@/lib/console/nav";
import { ConsoleMobileNav } from "./ConsoleMobileNav";

export function ConsoleHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 flex min-h-console-header items-center gap-console-sm border-b border-console-outline-variant bg-console-card px-console-md">
      <ConsoleMobileNav />

      <div className="flex items-center gap-console-sm lg:hidden">
        <LogoMark size={20} tone="currentColor" className="text-console-primary" />
        <span className="text-console-title-md font-semibold text-console-on-surface">Yazhi</span>
        <span className="rounded-console-full bg-console-subtle px-console-sm py-console-xs font-console-mono text-console-label-sm text-console-on-surface-variant">CONSOLE</span>
      </div>

      <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-console-sm text-console-body-sm lg:flex">
        <span className="truncate text-console-on-surface-variant">Console</span>
        <span aria-hidden="true" className="text-console-outline">
          /
        </span>
        <span className="truncate font-semibold text-console-on-surface">{labelForPath(pathname)}</span>
      </nav>
    </header>
  );
}
