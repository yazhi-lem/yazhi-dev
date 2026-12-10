/** `/console/audit` — recent activity and insight detail, inside the shell.

    Like the other console routes, the page reads nothing itself: `ConsoleAudit`
    is a client component behind the session gate, so a signed-out visitor
    receives no privileged payload. `noindex` is inherited from the layout. */

import { ConsoleAudit } from "@/components/console/ConsoleAudit";
import { ConsoleSignedOut } from "@/components/console/ConsoleSignedOut";

export default function ConsoleAuditPage() {
  return (
    <ConsoleSignedOut>
      <ConsoleAudit />
    </ConsoleSignedOut>
  );
}
