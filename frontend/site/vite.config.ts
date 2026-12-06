import { angularPlugins } from "@fz/dev/vite";
import { fuzzleyStyle } from "@fz/style/vite";
import { defineConfig } from "vite";
import {
  checkGameImages,
  checkGameManifests,
  proxyGameServers,
  readBuildInfo,
  servePlayPages,
  versionJson,
} from "./tools/vite-plugins.ts";

// Read once, so the footer and version.json name the same commit and time.
const buildInfo = readBuildInfo();

export default defineConfig({
  plugins: [
    angularPlugins(),
    fuzzleyStyle(),
    versionJson(buildInfo),
    servePlayPages(),
    proxyGameServers(),
    checkGameImages(),
    checkGameManifests(),
  ],
  define: {
    __BUILD_INFO__: JSON.stringify(buildInfo),
  },
  server: {
    port: 4200,
    host: true,
  },
});
