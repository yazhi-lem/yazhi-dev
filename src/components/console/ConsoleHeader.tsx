"use client";
/** The console header: the drawer trigger, the brand on narrow screens, the
    breadcrumb on wide ones, and — on the right — the utility group.

    The right group carries three real controls and nothing else:
      · a health pill, whose word comes from `/api/console/monitoring` and whose
        states are only the ones the contract defines;
      · the locale pills, which switch `<html lang>`, the `yazhi-locale` cookie
        and the number/date locale (console wording stays English until reviewed
        Tamil copy lands);
      · the Light / Dark pills, which flip `data-theme` on the console root.
    There is no search box and no port string: neither has anything behind it, and
    `gRPC :50051` would also echo internal topology.

    The breadcrumb reads `Console / <page>`: yazhi-api's account carries a company
    id but no workspace name, so naming a workspace here would be inventing one.

    Narrow screens: the health pill hides below `sm` (the health page still shows
    it), the `CONSOLE` badge hides the way Stitch hides it, and the group wraps
    rather than scrolling sideways. */

import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/ui/LogoMark";
import { Badge } from "@/components/console/console-ui";
import { useHealthStatus } from "@/lib/console/health-status";
import { labelForPath } from "@/lib/console/nav";
import { ConsoleLocaleToggle } from "./ConsoleLocaleToggle";
import { ConsoleMobileNav } from "./ConsoleMobileNav";
import { ConsoleThemeToggle, type ConsoleTheme } from "./ConsoleThemeToggle";

export function ConsoleHeader({ theme }: { theme: ConsoleTheme }) {
  const pathname = usePathname();
  const health = useHealthStatus();

  return (
    <header className="sticky top-0 z-30 flex min-h-console-header flex-wrap items-center gap-console-sm border-b border-console-outline-variant bg-console-card px-console-md">
      <ConsoleMobileNav />

      <div className="flex items-center gap-console-sm lg:hidden">
        <LogoMark size={20} tone="currentColor" className="text-console-primary" />
        <span className="text-console-title-md font-semibold text-console-on-surface">Yazhi</span>
        <span className="hidden rounded-console-full bg-console-subtle px-console-sm py-console-xs font-console-mono text-console-label-sm text-console-on-subtle sm:inline">CONSOLE</span>
      </div>

      <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-console-sm text-console-body-sm lg:flex">
        <span className="truncate text-console-on-surface-variant">Console</span>
        <span aria-hidden="true" className="text-console-outline">
          /
        </span>
        <span className="truncate font-semibold text-console-on-surface">{labelForPath(pathname)}</span>
      </nav>

      <div className="ms-auto flex flex-wrap items-center justify-end gap-console-xs">
        <span className="hidden sm:inline-flex" title={health.detail}>
          <Badge tone={health.tone}>{health.label}</Badge>
        </span>
        <ConsoleLocaleToggle />
        <ConsoleThemeToggle initial={theme} />
      </div>
    </header>
  );
}
