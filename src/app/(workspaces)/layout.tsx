import type { ReactNode } from "react";
import { CircleProvider } from "@/components/circle/CircleProvider";

/** The product workspaces (/workspaces, /guru, /nyaya, /kural, /kadai)
    share one Circle session. Each draws its own shell on `.bub-root`, so
    the Bubble UI themes are the shell's, not the site's. */
export default function WorkspacesLayout({ children }: { children: ReactNode }) {
  return (
    <CircleProvider>
      <div className="min-h-dvh">{children}</div>
    </CircleProvider>
  );
}
