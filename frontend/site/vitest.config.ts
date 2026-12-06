import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import angular, {
  type AnalogIntegrationPlugin,
} from "@analogjs/vite-plugin-angular";
import {
  angularSpecs,
  coverage,
  nodeSpecs,
  rootSettings,
  workers,
} from "@fz/dev/vitest";
import { normalizePath } from "vite";
import { defineConfig } from "vitest/config";

const shared = workers();

/** Matches model modules shared between the `app` and `tools` projects. */
const sharedModels = new RegExp(
  `^${normalizePath(import.meta.dirname).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/src/app/model/.*\\.ts$`,
);

/** Returns a file's text, or nothing where there is no such file. */
function textOf(path: string): string {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

/** Cache key for the `app` project, which declares `extends: false`. */
const appCacheKey = [
  readFileSync(import.meta.filename, "utf8"),
  sharedModels.source,
  ...["tsconfig.json", "tsconfig.spec.json"].map((name) =>
    textOf(join(import.meta.dirname, name)),
  ),
].join("\n");

/**
 * Has Analog pass shared model modules to Vite's oxc so `app` and `tools`
 * compile them identically and V8 coverage merges their runs.
 */
const passSharedModelsToOxc: AnalogIntegrationPlugin = {
  name: "pass-shared-models-to-oxc",
  analog: {
    setup(context) {
      context.registerTransformFilter((_code, id) => !sharedModels.test(id));
    },
  },
  configureVitest({ defineCacheKeyGenerator }) {
    defineCacheKeyGenerator(() => appCacheKey);
  },
};

export default defineConfig({
  test: {
    ...rootSettings(),
    coverage: coverage({
      include: ["src/**/*.ts", "tools/**/*.{ts,mjs}"],
      exclude: ["src/app/main.ts", "src/test-setup.ts", "src/app/testing/**"],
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
    }),
    projects: [
      {
        extends: false,
        plugins: [angular(), passSharedModelsToOxc],
        oxc: { include: sharedModels },
        define: {
          // Static stand-in so Vitest never spawns git via readBuildInfo().
          __BUILD_INFO__: JSON.stringify({
            version: "0.0.0",
            commit: "dev",
            buildTime: "1970-01-01T00:00:00.000Z",
          }),
        },
        test: { name: "app", ...angularSpecs(), ...shared },
      },
      {
        extends: false,
        test: {
          name: "tools",
          ...nodeSpecs(["tools/**/*.spec.ts"]),
          ...shared,
        },
      },
    ],
  },
});
