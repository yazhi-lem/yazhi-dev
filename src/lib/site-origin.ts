/** The public origin. Set `NEXT_PUBLIC_SITE_URL` on a mirror; yazhi.dev is
    the canonical deployment and the default. */
export const SITE_ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "https://yazhi.dev";
