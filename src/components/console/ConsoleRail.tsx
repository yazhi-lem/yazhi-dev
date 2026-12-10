"use client";
/** The console rail: brand, the three navigation groups, and the footer
    links. Desktop only in this slice — the mobile drawer is M1-S2b and
    renders the same `CONSOLE_NAV` list.

    An item with no page yet is text, not a link: it keeps its label and
    icon and says "Soon", so nothing here can 404. Search, the language
    toggle and the workspace switcher are deliberately absent until the
    slices that wire them (M1-S3 / M3-S1). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/ui/LogoMark";
import { CONSOLE_FOOTER_NAV, CONSOLE_NAV, type ConsoleNavItem } from "@/lib/console/nav";
import { ConsoleIcon } from "./ConsoleIcon";

/** `/console` is a prefix of every other item, so it matches itself only. */
function isActive(pathname: string, href: string): boolean {
  if (href === "/console") return pathname === "/console" || pathname === "/console/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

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
      className={`flex min-h-console-tap items-center gap-console-sm rounded-console px-console-sm text-console-body-sm transition-colors duration-150 ease-out ${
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

export function ConsoleRail() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-console-rail shrink-0 flex-col border-r border-console-outline-variant bg-console-card lg:flex">
      <div className="flex min-h-console-header items-center gap-console-sm border-b border-console-outline-variant px-console-md">
        <LogoMark size={22} tone="currentColor" className="text-console-primary" />
        <span className="text-console-title-lg font-semibold tracking-tight text-console-on-surface">Yazhi</span>
        <span className="rounded-console-full bg-console-subtle px-console-sm py-console-xs font-console-mono text-console-label-sm text-console-on-surface-variant">
          CONSOLE
        </span>
      </div>

      <nav aria-label="Console navigation" className="flex flex-1 flex-col gap-console-lg overflow-y-auto p-console-md">
        {CONSOLE_NAV.map((section) => (
          <div key={section.id} className="flex flex-col gap-console-xs">
            <p className="px-console-sm font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">
              {section.eyebrow}
            </p>
            <ul className="flex flex-col gap-console-xs">
              {section.items.map((item) => (
                <li key={item.id}>
                  <RailItem item={item} active={isActive(pathname, item.href)} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex flex-col gap-console-xs border-t border-console-outline-variant p-console-md">
        {CONSOLE_FOOTER_NAV.map((item) => (
          <RailItem key={item.id} item={item} active={isActive(pathname, item.href)} />
        ))}
      </div>
    </aside>
  );
}
