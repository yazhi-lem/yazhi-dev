import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans, Source_Code_Pro } from "next/font/google";
import { ConsoleSessionProvider } from "@/lib/console/session-client";
import { THEME_KEY, clampTheme } from "@/lib/console/theme";

/** `/console` mounts its own design system: the `.console-root` scope from
    `packages/bubble/styles/tokens.css`, plus the two faces that layer asks
    for. Loading them here rather than in the root layout keeps the site's
    font payload unchanged — only a console visitor downloads them.
    `--font-console-latin` / `--font-console-code` are the hook names the
    tokens read; they differ from the `@theme` keys on purpose, so no token
    references a name that maps back to it.

    Tamil is not loaded here: `--console-font-tamil` falls back to the site's
    rounded Baloo Thambi 2 stack, the face the specification names for Tamil
    body text. A console Tamil face would be one line in `tokens.css`.

    `ConsoleSessionProvider` is the console's own session (`/api/console/*`,
    which knows operator keys, CSRF and admin mode). The site keeps `useCircle`
    for everything outside `/console`; the console no longer borrows it. The
    shell itself is mounted by the `(shell)` group below, so `/console/login`
    can render without a rail. */

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-console-latin",
  display: "swap",
});

const code = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-console-code",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Console — Yazhi",
  description: "Sovereign AI workspace: services, keys, usage and team access.",
  robots: { index: false, follow: false }, // a signed-in surface is not a landing page
};

export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const theme = clampTheme((await cookies()).get(THEME_KEY)?.value);
  return (
    <ConsoleSessionProvider>
      {/* The console's own palette switch, server-read from the cookie so the first
          paint is already the chosen theme. Light stays the default. */}
      <div data-theme={theme} className={`${sans.variable} ${code.variable} console-root min-h-dvh bg-console-surface`}>{children}</div>
    </ConsoleSessionProvider>
  );
}
