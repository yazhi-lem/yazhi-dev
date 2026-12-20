/** Process-global slots keyed by a symbol, with the cast kept in one place.
 *
 * A module-level `Map` is re-created when Next's dev server re-evaluates a
 * module, so state that must outlive that (the translate memory, the bubble
 * registry) hangs off `globalThis` under a `Symbol.for` key. `globalThis` has
 * no symbol index signature, so reading the slot used to need an
 * `as unknown as Record<symbol, T | undefined>` cast at every call site (#65).
 * `Reflect` takes the symbol key without the cast and this helper gives the
 * slot its own type.
 */

export function globalSlot<T>(key: symbol, create: () => T): T {
  const existing = Reflect.get(globalThis, key) as T | undefined;
  if (existing !== undefined) return existing;
  const created = create();
  Reflect.set(globalThis, key, created);
  return created;
}
