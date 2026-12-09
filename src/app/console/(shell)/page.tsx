/** `/console` — the console landing route.

    The page stays a server component and the body is a client component:
    whether anyone is signed in is only knowable in the browser, so
    `ConsoleSignedOut` is the gate, and inside it `ConsoleOverview` reads the
    two operator routes itself. That keeps privileged data out of the RSC
    payload a signed-out visitor receives — the children are not fetched, only
    rendered once the session resolves.

    Every figure on the page comes from a typed field of a successful read; a
    missing read renders its own state rather than a friendly placeholder. */

import { ConsoleOverview } from "@/components/console/ConsoleOverview";
import { ConsoleSignedOut } from "@/components/console/ConsoleSignedOut";

export default function ConsolePage() {
  return (
    <ConsoleSignedOut>
      <ConsoleOverview />
    </ConsoleSignedOut>
  );
}
