/** The console frame: a fixed 256 px rail and the fluid main region, inside
    the console's own token layer (`tokens.css`).

    This slice draws the desktop frame; the header, the mobile drawer, the
    signed-out state and the account chip arrive in M1-S2b. Search and the
    language toggle are not built here at all, so no control does nothing. */

import type { ReactNode } from "react";
import { ConsoleRail } from "./ConsoleRail";

export function ConsoleShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-console">
      <a
        href="#console-main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-console-sm focus:rounded-console focus:bg-console-primary focus:px-console-md focus:py-console-sm focus:text-console-body-sm focus:text-console-on-primary"
      >
        Skip to console content
      </a>
      <ConsoleRail />
      <main id="console-main" className="min-w-0 flex-1 px-console-page py-console-section">
        {children}
      </main>
    </div>
  );
}
