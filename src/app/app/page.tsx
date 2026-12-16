import { BubbleAppHost, type InitialThread } from "@/components/app/BubbleAppHost";
import { bubbleFor, DEFAULT_BUBBLE_SLUG, workspaceFor } from "@/components/app/bubbles";
import { appMetadata } from "@/components/app/metadata";
import { registryBubbles } from "@/components/app/registry-server";

/** `/app` is request-time: the selection is in the query string and the
    registry half of the tray is read per request. Rendering it on the server
    is the point — a reader without JavaScript still gets the tray, every
    bubble's identity, and the canvas for the selected one (`?ws=guru` mounts
    the workspace shell from the URL alone). */

export const generateMetadata = appMetadata;

type AppSearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AppPage({ searchParams }: { searchParams: AppSearchParams }) {
  const params = await searchParams;
  const requested = first(params.b);
  const wsParam = first(params.ws);
  const viewParam = first(params.view);

  const wsEntry = workspaceFor(wsParam);

  // `?ws=guru` alone selects that workspace's bubble; an explicit `?b` wins
  const slug = requested ?? (wsEntry ? `ws.${wsEntry.id}` : DEFAULT_BUBBLE_SLUG);
  const bubble = bubbleFor(slug);

  // the registry half of the tray; an empty list (registry down, no session,
  // timeout) is a perfectly good answer and never blocks the paint
  const registry = await registryBubbles();

  // `?b=<registry id>` (the hub's "Open in the app" link): bubbleFor() only
  // knows the built-ins, so select a published bubble the tray will hold.
  // A built-in with the same id still wins, as in withRegistry().
  const registrySlug =
    requested && bubble.slug !== requested && registry.some((m) => m.id === requested) ? requested : undefined;

  // the built-in actually selected; a registry selection carries no
  // workspace, so the fallback demo must not lend it one
  const builtIn = registrySlug ? undefined : bubble;

  // a demo bubble knows its workspace even without `?ws`; `?ws` always wins
  const workspace = wsEntry ?? (builtIn?.kind === "demo" ? workspaceFor(builtIn.workspace) : undefined);
  const view = viewParam ?? (builtIn?.kind === "demo" ? builtIn.view : undefined);

  const threadId = first(params.t) ?? "new";
  const q = params.q;
  const questions = (Array.isArray(q) ? q : q ? [q] : []).filter(
    (x): x is string => typeof x === "string" && x.trim().length > 0
  );

  const initialThread: InitialThread = {
    id: threadId,
    bubble: registrySlug ?? bubble.slug,
    questions,
    fromLink: questions.length > 0,
  };

  return (
    <BubbleAppHost
      initialBubbleSlug={registrySlug ?? bubble.slug}
      initialWorkspace={workspace?.id ?? (builtIn?.kind === "workspace" ? builtIn.slug.replace(/^ws\./, "") : undefined)}
      initialView={view}
      initialThreadId={threadId}
      initialThread={initialThread}
      registry={registry}
      circleReady={false}
    />
  );
}
