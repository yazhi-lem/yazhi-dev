/** The console frame: a fixed 256 px rail, a sticky 64 px header, and the
    fluid main region, inside the console's own token layer (`tokens.css`).

    This stays a server component; the interactive parts are imported client
    components, so a console page does not inherit a client boundary. */

import type { ReactNode } from "react";
import { ConsoleHeader } from "./ConsoleHeader";
import { ConsoleRail } from "./ConsoleRail";

export function ConsoleShell({ children, theme }: { children: ReactNode; theme: "light" | "dark" }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-console">
      <a
        href="#console-main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-console-sm focus:min-h-console-tap focus:rounded-console focus:bg-console-primary focus:px-console-md focus:py-console-sm focus:text-console-body-sm focus:text-console-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-primary"
      >
        Skip to console content
      </a>
      <ConsoleRail />
      <div className="flex min-w-0 flex-1 flex-col">
        <ConsoleHeader theme={theme} />
        <main id="console-main" className="flex-1 px-console-page py-console-section">
          {children}
        </main>
      </div>
    </div>
  );
}
