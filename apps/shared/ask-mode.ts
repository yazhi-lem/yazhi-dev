/** Which mode a workspace Ask screen is in, from the Circle session check.
    Pure, so the rule "never claim signed-out when the check only failed"
    is tested without a browser.

      checking    — the check has not answered yet
      live        — signed in: questions go to yazhi-api as this person
      sample      — signed out: sample answers, with a Sign in button
      unavailable — the check failed: sample answers, with Try again,
                    because the person may well be signed in */
export type AskMode = "checking" | "live" | "sample" | "unavailable";

export type CircleStatus = "loading" | "signed-in" | "signed-out" | "error";

export function askModeFor(status: CircleStatus): AskMode {
  switch (status) {
    case "loading":
      return "checking";
    case "signed-in":
      return "live";
    case "signed-out":
      return "sample";
    case "error":
      return "unavailable";
  }
}

/** True when what the screen shows comes from its bundled samples. */
export function answersFromSamples(mode: AskMode): boolean {
  return mode === "sample" || mode === "unavailable";
}

/** A thread turn as far as live answers go. */
type LiveTurn = { live?: { streaming?: boolean } };

/** The thread without its live answers: they belong to the signed-in person,
    so they leave once the screen stops being live. Same array when there is
    nothing to drop, so a store holding it does not re-render. */
export function withoutLiveTurns<T extends LiveTurn>(turns: T[]): T[] {
  return turns.some((t) => t.live) ? turns.filter((t) => !t.live) : turns;
}

/** True while any live answer is still streaming in. */
export function streamingAnswer(turns: LiveTurn[]): boolean {
  return turns.some((t) => t.live?.streaming === true);
}
