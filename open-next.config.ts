import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Default config: static-assets incremental cache. No R2/KV/D1 bindings are
// declared, so nothing extra must be provisioned in the Cloudflare account
// before the first deploy. See docs/SITE.md §5 for the deploy story.
export default defineCloudflareConfig();
