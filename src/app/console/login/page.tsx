/** `/console/login` — the sign-in route.

    It sits outside `(shell)` deliberately: the rail is a signed-in surface, and
    a gate around the page that creates the session would refuse to render.
    `searchParams` is a Promise in Next 16, so the flag is read on the server and
    the form stays a client component with no `useSearchParams` and no Suspense
    boundary to remember. */

import type { Metadata } from "next";
import { ConsoleLogin } from "@/components/console/ConsoleLogin";

export const metadata: Metadata = { title: "Sign in — Console — Yazhi" };

export default async function ConsoleLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ signedOut?: string }>;
}) {
  const { signedOut } = await searchParams;
  return <ConsoleLogin signedOut={signedOut === "1"} />;
}
