/** `/console/corpus` — the domain corpus browser, inside the shell.

    The page reads nothing itself: `ConsoleCorpus` is a client component behind
    the session gate, so a signed-out visitor receives no privileged payload.
    `noindex` is inherited from the console layout. */

import { ConsoleCorpus } from "@/components/console/ConsoleCorpus";
import { ConsoleSignedOut } from "@/components/console/ConsoleSignedOut";

export default function ConsoleCorpusPage() {
  return (
    <ConsoleSignedOut>
      <ConsoleCorpus />
    </ConsoleSignedOut>
  );
}
