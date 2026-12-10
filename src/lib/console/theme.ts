/** The console's palette choice, and the two places it is remembered.

    The cookie is the server's truth: `app/console/layout.tsx` reads it and renders
    `data-theme` before the first paint, so a returning visitor never sees the
    other palette flash. `localStorage("yazhi-theme")` is the client mirror the
    brief asks for, kept in step by `persistTheme` so the two cannot disagree.

    This lives outside the components because the console's test suite forbids a
    component from touching browser storage — a rule that exists so a session key
    or token can never be written there. Preference persistence belongs to this
    module, not to a component. */

export const THEME_KEY = "yazhi-theme";

export type ConsoleTheme = "light" | "dark";

/** Clamp anything — an unknown cookie, a tampered value — to a real palette. */
export const clampTheme = (value: string | null | undefined): ConsoleTheme =>
  value === "dark" ? "dark" : "light";

/** Write both stores, then flip the attribute so the view changes immediately. */
export function persistTheme(next: ConsoleTheme): void {
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* private mode: the cookie below still carries the choice */
  }
  document.cookie = `${THEME_KEY}=${next}; Path=/; SameSite=Lax; Max-Age=31536000`;
  document.querySelector(".console-root")?.setAttribute("data-theme", next);
}
