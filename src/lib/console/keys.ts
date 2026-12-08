/** Pure normalisation for the API-key catalog. The catalog carries domains and
    roles only — never key material, key hashes or Bearer tokens. */

import type {
  ConsoleIssuableDomain, ConsoleIssuableDomains, ConsoleUnavailableDomain,
} from "./contract";
import { ConsoleError } from "./error";

const rec = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const list = <T>(v: unknown, f: (x: unknown) => T): T[] => (Array.isArray(v) ? v.map(f) : []);

const issuer = (raw: unknown): ConsoleIssuableDomain => {
  const r = rec(raw) ? raw : {};
  return { domain: str(r.domain), roles: strs(r.roles) };
};
const unavailable = (raw: unknown): ConsoleUnavailableDomain => {
  const r = rec(raw) ? raw : {};
  return { domain: str(r.domain), reason: str(r.reason) };
};

export function toIssuable(raw: unknown): ConsoleIssuableDomains {
  if (!rec(raw)) throw new ConsoleError(502, "internal", "yazhi-api returned no issuable domains.");
  // An empty catalog and a broken response look identical downstream. Require
  // at least one of the two fields: "nothing issuable" must be said, not implied.
  if (!("domains" in raw) && !("unavailable_domains" in raw)) {
    throw new ConsoleError(502, "internal", "yazhi-api returned no issuable domains.");
  }
  return {
    domains: list(raw.domains, issuer),
    unavailableDomains: list(raw.unavailable_domains, unavailable),
  };
}
