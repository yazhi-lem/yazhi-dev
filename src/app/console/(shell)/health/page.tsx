/** `/console/health` — the system-health route inside the shell.

    Like `/console`, the page reads nothing itself: `ConsoleHealth` is a client
    component behind the session gate, so a signed-out visitor receives no
    privileged payload. `noindex` is inherited from the console layout. */

import { ConsoleHealth } from "@/components/console/ConsoleHealth";
import { ConsoleSignedOut } from "@/components/console/ConsoleSignedOut";

export default function ConsoleHealthPage() {
  return (
    <ConsoleSignedOut>
      <ConsoleHealth />
    </ConsoleSignedOut>
  );
}
