import path from "node:path";
import { angularTests } from "@fz/dev/vitest";
import { type TestProjectConfiguration, defineConfig } from "vitest/config";

/** Resolves `@/`, which the code imports `src/` through, as the build does. */
const SRC_ALIAS = {
  find: /^@\//,
  replacement: path.resolve(import.meta.dirname, "src") + "/",
};

/**
 * The setup file that seeds `Math.random` before each test, in both
 * projects, so a game built without a source of its own deals the same cards
 * on every run, and a deal a test fails on is dealt again when it is run
 * again.
 */
const RANDOM_SETUP = "src/random-setup.ts";

const config = angularTests({
  include: ["src/**/*.ts", "tools/**/*.mjs"],
  exclude: [RANDOM_SETUP, "src/**/testing/**"],
  // Floors a little under the suite's real figures; raise them as they rise.
  thresholds: {
    "src/**": {
      statements: 95,
      branches: 88,
      functions: 96,
      lines: 96,
    },
    // Low, since of the scripts only the layout check and the screenshots'
    // board finder have specs: the card atlas's build, and what runs in
    // Chrome, are left to the scripts' own runs.
    "tools/**": {
      statements: 10,
      branches: 19,
      functions: 9,
      lines: 10,
    },
  },
  projects: {
    root: import.meta.dirname,
    // The engine and the games touch no page, but for the Phaser adapter and
    // the board it builds, whose specs run real Phaser in `dom`.
    pure: [
      "src/engine/core",
      "src/engine/render/deck",
      "src/engine/render/input",
      "src/engine/render/layout",
      "src/engine/render/view",
      "src/engine/tableau",
      "src/games",
      "tools",
    ],
  },
});

export default defineConfig({
  ...config,
  test: {
    ...config.test,
    // Each project is declared apart from this config, so takes no alias
    // from it, and `pure` has no setup file of its own to seed in.
    projects: (config.test?.projects ?? []).map(withAliasAndSeed),
  },
});

/**
 * Returns a project that resolves `@/` as the build does, and seeds
 * `Math.random` after its own setup.
 */
function withAliasAndSeed(
  project: TestProjectConfiguration,
): TestProjectConfiguration {
  if (typeof project !== "object" || project instanceof Promise) {
    return project;
  }
  return {
    ...project,
    resolve: { ...project.resolve, alias: [SRC_ALIAS] },
    test: {
      ...project.test,
      setupFiles: [project.test?.setupFiles ?? [], RANDOM_SETUP].flat(),
    },
  };
}
