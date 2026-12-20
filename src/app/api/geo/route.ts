import { NextRequest, NextResponse } from "next/server";

/** Auto-detected node region for onboarding — anonymized by design.
    The hosting edge network resolves the request IP to city/region/country
    headers before this route ever runs; we read only those derived labels
    and return a coarse cluster string. The IP address itself is never
    read, stored, or forwarded anywhere. Absent in local dev (no edge
    network), where callers should fall back to "Unknown region".
    Cloudflare (the deployment target, via OpenNext — see wrangler.jsonc)
    sends `cf-ipcity` / `cf-ipcountry` / `cf-region`; the legacy Vercel
    `x-vercel-ip-*` headers are kept as a fallback for preview environments
    that still set them. */
export function GET(req: NextRequest) {
  const rawCity = req.headers.get("cf-ipcity") ?? req.headers.get("x-vercel-ip-city");
  const region =
    req.headers.get("cf-region") ??
    req.headers.get("cf-ipcountry-region") ??
    req.headers.get("x-vercel-ip-country-region");
  const country = req.headers.get("cf-ipcountry") ?? req.headers.get("x-vercel-ip-country");

  let city: string | null = null;
  if (rawCity) {
    try {
      city = decodeURIComponent(rawCity);
    } catch {
      city = null;
    }
  }
  const cluster = city ?? (region && country ? `${region}, ${country}` : country ?? "Unknown region");

  return NextResponse.json({ cluster, country: country ?? null });
}
