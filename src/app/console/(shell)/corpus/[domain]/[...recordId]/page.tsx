/** `/console/corpus/[domain]/[...recordId]` — one record, inside the shell.

    The catch-all is real: a record id may contain slashes, which is why the
    route uses `[...recordId]`. Next 16 hands `params` as a Promise and types the
    catch-all as `string[]`; any typed URL is possible, so an empty or malformed
    id is joined to `""` and the client renders its `not_found` state instead of
    fetching something that cannot exist.

    The page fetches nothing itself: `ConsoleRecord` is a client component behind
    the session gate, so a signed-out visitor receives no privileged payload. */

import { ConsoleRecord } from "@/components/console/ConsoleRecord";
import { ConsoleSignedOut } from "@/components/console/ConsoleSignedOut";

export default async function ConsoleRecordPage({
  params,
}: {
  params: Promise<{ domain: string; recordId: string[] }>;
}) {
  const { domain, recordId } = await params;
  const id = Array.isArray(recordId) ? recordId.join("/") : "";
  return (
    <ConsoleSignedOut>
      <ConsoleRecord domain={typeof domain === "string" ? domain : ""} recordId={id} />
    </ConsoleSignedOut>
  );
}
