/** A per-process sliding-window counter for password sign-in.
    Cheap by design: one map, no storage. It is not a shared limiter — behind
    more than one instance each replica counts separately, so the e2e answer is
    the per-replica limit. That is still enough to stop a script hammering one
    connection, and it costs a failed sign-in nothing but a Map entry. */

const DEFAULT_LIMIT = 5;
const DEFAULT_WINDOW_MS = 60_000;
/** A hard cap so a spray of unique keys cannot grow the map without bound. */
const MAX_KEYS = 10_000;

export class LoginLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  constructor(limit = DEFAULT_LIMIT, windowMs = DEFAULT_WINDOW_MS, now: () => number = Date.now) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
  }

  /** Seconds to wait, or 0 when the key may try now. */
  blockedFor(key: string): number {
    const at = this.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => at - t < this.windowMs);
    if (recent.length === 0) {
      this.hits.delete(key);
      return 0;
    }
    this.hits.set(key, recent);
    if (recent.length < this.limit) return 0;
    return Math.max(1, Math.ceil((recent[0] + this.windowMs - at) / 1000));
  }

  /** Record a failed attempt. */
  fail(key: string): void {
    if (this.hits.size >= MAX_KEYS && !this.hits.has(key)) this.prune();
    const at = this.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => at - t < this.windowMs);
    recent.push(at);
    this.hits.set(key, recent);
  }

  /** Tracked keys; exposed so the bound is testable. */
  get size(): number {
    return this.hits.size;
  }

  /** Forget a key after a successful sign-in. */
  clear(key: string): void {
    this.hits.delete(key);
  }

  private prune(): void {
    const at = this.now();
    for (const [k, times] of this.hits) {
      if (times.every((t) => at - t >= this.windowMs)) this.hits.delete(k);
    }
    if (this.hits.size >= MAX_KEYS) this.hits.clear();
  }
}

/** One limiter for the whole process, injected into the session route. */
export const loginLimiter = new LoginLimiter();
