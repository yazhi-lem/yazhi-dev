/** `/console` — the console landing route.

    This slice ships the frame, so the page says exactly that: the rail and
    the title are real, and the body states that nothing is connected yet.
    No request count, ₹ balance, key or gateway fact is drawn until the
    backend slice that serves it lands — a friendly placeholder in place of
    a real number is the failure this rule exists to prevent. */

export default function ConsolePage() {
  return (
    <div className="flex flex-col gap-console-lg">
      <header className="flex flex-col gap-console-xs">
        <p className="font-console-mono text-console-label-sm tracking-wide text-console-on-surface-variant">OVERVIEW</p>
        <h1 className="text-console-headline-lg font-bold text-console-on-surface">Overview</h1>
        <p className="max-w-prose text-console-body-md text-console-on-surface-variant">
          Your workspaces, API keys and usage will appear here as each console slice ships.
        </p>
      </header>

      <section aria-labelledby="console-status" className="rounded-console-md border border-console-outline-variant bg-console-card p-console-lg">
        <h2 id="console-status" className="text-console-title-md font-semibold text-console-on-surface">
          What is connected
        </h2>
        <p className="mt-console-sm max-w-prose text-console-body-sm text-console-on-surface-variant">
          Nothing yet. The rail and this page are the frame: no metric, key, amount or gateway
          status is shown until the slice that reads it from yazhi-api is live.
        </p>
      </section>
    </div>
  );
}
