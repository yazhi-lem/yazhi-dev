/** The console shell wraps every console route except the ones that must not
    sit inside a rail — `/console/login` lives outside this group, so the sign-in
    screen cannot be gated by the session it is there to create.

    A route group does not touch the URL: `/console` is still `/console`. */

import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { THEME_KEY, clampTheme } from "@/lib/console/theme";
import { ConsoleShell } from "@/components/console/ConsoleShell";

/** `cookies()` is memoised per request, so reading the theme here and in the
    console layout costs nothing extra; the shell only needs it to seed the
    header's toggle with the palette the server already rendered. */
export default async function ConsoleShellLayout({ children }: { children: ReactNode }) {
  const theme = clampTheme((await cookies()).get(THEME_KEY)?.value);
  return <ConsoleShell theme={theme}>{children}</ConsoleShell>;
}
