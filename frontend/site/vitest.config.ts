import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";

export default defineConfig(
  angularTests({
    include: ["src/**/*.ts", "tools/**/*.{ts,mjs}"],
    exclude: ["src/app/main.ts", "src/app/testing/**"],
    thresholds: {
      // The tools' floors sit far lower, since what they copy and write
      // runs only in a real build.
      "src/**": {
        statements: 99,
        branches: 92,
        functions: 100,
        lines: 99,
      },
      "tools/**": {
        statements: 58,
        branches: 65,
        functions: 66,
        lines: 57,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The scripts touch no page.
      pure: ["tools"],
      // The models, which the scripts read too, though their own specs run
      // with the app's.
      shared: ["src/app/model"],
    },
    // Static stand-in so Vitest never spawns git via readBuildInfo().
    define: {
      __BUILD_INFO__: JSON.stringify({
        version: "0.0.0",
        commit: "dev",
        buildTime: "1970-01-01T00:00:00.000Z",
      }),
    },
  }),
);
