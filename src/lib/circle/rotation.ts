/** Refresh-token rotation without the races. Pure: no cookies, no gRPC, so
    it can be tested with `node --test` alone. `session.ts` wires it to the
    cookie jar and to Circle.

    The refresh token is single-use. Two requests that arrive together with
    a lapsed access cookie (a chat turn and the session poll, or two tabs)
    both hold the same refresh token. Before this, both sent it: one won and
    wrote the new pair, the other got 401 and deleted the cookies the winner
    had just written, and the person was signed out with nothing to act on.

    Now, within one server process, the second caller joins the first
    caller's refresh and gets the same new pair, including for a few seconds
    after it lands, so a request that was a moment late still finds it. The
    window is kept short on purpose: inside it a replayed old refresh token
    gets the new pair without Circle seeing the reuse, so it covers only the
    sub-second race it exists for. Tokens are held by their SHA-256, never
    as raw strings. A rejected refresh returns null and the caller does NOT delete the
    cookies: across processes a 401 cannot be told apart from another
    request's rotation, and deleting would undo it. A refresh token that is
    really dead costs one refused call per request until the person signs
    in again, which rewrites both cookies. */

export interface RotatedTokens {
  accessToken: string;
  refreshToken: string;
}

export type Rotator<T> = ((refreshToken: string) => Promise<T | null>) & {
  forget: (refreshToken: string) => Promise<void>;
};

/** How long a finished refresh stays joinable, in milliseconds. */
export const ROTATION_GRACE_MS = 5_000;

async function fingerprint(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createRotator<T extends RotatedTokens>({
  refresh,
  isRejected,
  graceMs = ROTATION_GRACE_MS,
}: {
  refresh: (refreshToken: string) => Promise<T>;
  /** True when the failure means "this refresh token is not accepted". */
  isRejected: (err: unknown) => boolean;
  graceMs?: number;
}): Rotator<T> {
  const recent = new Map<string, Promise<T>>();

  async function rotate(refreshToken: string): Promise<T | null> {
    const key = await fingerprint(refreshToken);
    let pending = recent.get(key);
    if (!pending) {
      pending = refresh(refreshToken);
      recent.set(key, pending);
      pending.then(
        () => {
          const timer = setTimeout(() => recent.delete(key), graceMs);
          // Never keep a Node process alive just to forget a token.
          if (typeof timer === "object" && timer !== null && "unref" in timer) timer.unref();
        },
        // A failure is not cached: the next request may try again.
        () => recent.delete(key)
      );
    }
    try {
      return await pending;
    } catch (err) {
      if (isRejected(err)) return null;
      throw err;
    }
  }

  /** Drop any finished refresh for this token, so sign-out ends the grace
      window at once instead of leaving the new pair joinable. */
  async function forget(refreshToken: string): Promise<void> {
    recent.delete(await fingerprint(refreshToken));
  }

  return Object.assign(rotate, { forget });
}
