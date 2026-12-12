import path from "node:path";
import { angularTests } from "@fz/dev/vitest";
import { type TestProjectConfiguration, defineConfig } from "vitest/config";

/** Resolves `@/`, which the code imports `src/` through, as the build does. */
const SRC_ALIAS = {
  find: /^@\//,
  replacement: path.resolve(import.meta.dirname, "src") + "/",
};

const config = angularTests({
  exclude: ["src/**/testing/**"],
  thresholds: {
    // A floor a little under the suite's real figures; raise it as they
    // rise.
    statements: 95,
    branches: 88,
    functions: 96,
    lines: 96,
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
    // from it.
    projects: (config.test?.projects ?? []).map(withSrcAlias),
  },
});

/** Returns a project that resolves `@/` as the build does. */
function withSrcAlias(
  project: TestProjectConfiguration,
): TestProjectConfiguration {
  if (typeof project !== "object" || project instanceof Promise) {
    return project;
  }
  return { ...project, resolve: { ...project.resolve, alias: [SRC_ALIAS] } };
}
