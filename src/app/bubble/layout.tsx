import type { ReactNode } from "react";

/** /bubble is the library page, not a product surface: it brings its own
    header and its own light/dark tokens (`.bub-root`), so the layout only
    gets out of the way. */
export default function BubbleLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
