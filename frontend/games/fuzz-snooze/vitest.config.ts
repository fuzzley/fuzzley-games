import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";

/**
 * The floor every layer is held to while the game is still being built: low,
 * since a layer's figures move with each part that lands, its specs with it.
 * Once the game is whole, each layer's is raised to a little under its
 * figures.
 */
const BUILDING_FLOOR = {
  statements: 80,
  branches: 70,
  functions: 80,
  lines: 80,
};

export default defineConfig(
  angularTests({
    // The specs' helpers in src/testing/, and the scripts, are measured with
    // no floor, so what of them goes untested shows. A helper in a testing
    // folder within a layer is held to the layer's floor.
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts"],
    // A floor over a folder with no file yet holds nothing, and holds its
    // first file the moment it is written.
    thresholds: {
      "src/rules/**": BUILDING_FLOOR,
      "src/view/**": BUILDING_FLOOR,
      "src/scene/**": BUILDING_FLOOR,
      "src/app/**": BUILDING_FLOOR,
    },
    projects: {
      root: import.meta.dirname,
      // The rules, the view, the specs' helpers and the scripts touch no
      // page.
      pure: ["src/rules", "src/view", "src/testing", "tools"],
      // The specs that time the game, in a folder named benchmarks in any
      // layer, and those that play whole games, without the coverage that
      // would slow them several times over: the other specs alone hold the
      // layers to their floors. test:coverage runs them with
      // --passWithNoTests until the first is written.
      sim: ["src/**/benchmarks", "src/testing/long_games"],
    },
  }),
);
