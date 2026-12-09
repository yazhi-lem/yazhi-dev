/** The console shell wraps every console route except the ones that must not
    sit inside a rail — `/console/login` lives outside this group, so the sign-in
    screen cannot be gated by the session it is there to create.

    A route group does not touch the URL: `/console` is still `/console`. */

import type { ReactNode } from "react";
import { ConsoleShell } from "@/components/console/ConsoleShell";

export default function ConsoleShellLayout({ children }: { children: ReactNode }) {
  return <ConsoleShell>{children}</ConsoleShell>;
}
