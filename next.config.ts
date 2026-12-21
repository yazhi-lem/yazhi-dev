import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

// Makes Cloudflare bindings (wrangler.jsonc) available in `next dev`.
// No-op in production builds; the OpenNext build reads open-next.config.ts.
initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  // the Bubble UI library is one page now; its old sub-pages point into it
  async redirects() {
    return [
      { source: "/bubble/design", destination: "/bubble", permanent: true },
      { source: "/bubble/components", destination: "/bubble", permanent: true },
      { source: "/bubble/modules", destination: "/bubble", permanent: true },
      { source: "/bubble/pages", destination: "/bubble", permanent: true },
      { source: "/bubble/pages/:slug", destination: "/bubble", permanent: true },
    ];
  },
};

export default nextConfig;
