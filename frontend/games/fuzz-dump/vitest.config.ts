import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";

export default defineConfig(
  angularTests({
    // The specs' helpers in src/testing/, and the scripts, are measured with
    // no floor, so what of them goes untested shows. A helper in a testing
    // folder within a layer is held to the layer's floor.
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts"],
    // Each layer's floor sits a little under the figures its specs reach.
    thresholds: {
      "src/rules/**": {
        statements: 100,
        branches: 99.5,
        functions: 100,
        lines: 100,
      },
      "src/view/**": {
        statements: 99,
        branches: 96,
        functions: 100,
        lines: 99,
      },
      // The scene and the shell keep more room until the scene's last work
      // lands.
      "src/scene/**": {
        statements: 98,
        branches: 94,
        functions: 99,
        lines: 98,
      },
      "src/app/**": {
        statements: 98,
        branches: 95,
        functions: 98,
        lines: 98,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The rules, the view, the specs' helpers and the scripts touch no
      // page.
      pure: ["src/rules", "src/view", "src/testing", "tools"],
      // The specs that time the game, in a folder named benchmarks in any
      // layer, without the coverage that would slow them several times over:
      // the other specs alone hold the layers to their floors.
      sim: [
        "src/**/benchmarks",
        // The players' figures and their long games.
        "src/testing/long_games",
      ],
    },
  }),
);
