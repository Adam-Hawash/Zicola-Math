import { defineCloudflareConfig } from "@opennextjs/cloudflare";
const config = defineCloudflareConfig({
  // For best results consider enabling R2 caching
  // See https://opennext.js.org/cloudflare/caching for more details
  // incrementalCache: r2IncrementalCache
});
config.default.minify = true;
export default config;
