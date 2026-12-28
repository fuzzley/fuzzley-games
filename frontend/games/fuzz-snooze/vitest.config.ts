import { angularTests, jointFloor } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";
import { HELD_AS_RULES } from "./eslint.config.js";

export default defineConfig(
  angularTests({
    // The specs' helpers in src/testing/ but those held at the floor below,
    // and the scripts, are measured with no floor, so what of them goes
    // untested shows. A helper in a testing folder within a layer is held to
    // the layer's floor.
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts"],
    // Each layer's floor sits a little under the figures its specs reach, so
    // a part without specs fails the run.
    thresholds: {
      "src/rules/**": {
        statements: 100,
        branches: 99.5,
        functions: 100,
        lines: 100,
      },
      "src/view/**": {
        statements: 99.5,
        branches: 97.5,
        functions: 100,
        lines: 99.5,
      },
      // The specs' helpers held as the rules are, from `eslint.config.js`.
      ...jointFloor(HELD_AS_RULES, {
        statements: 98,
        branches: 96,
        functions: 100,
        lines: 98,
      }),
      // The scene keeps more room under its figures, since a line there that
      // only a browser runs would fail a floor of 100.
      "src/scene/**": {
        statements: 99,
        branches: 97,
        functions: 98,
        lines: 99,
      },
      "src/app/**": {
        statements: 99.5,
        branches: 98.5,
        functions: 99,
        lines: 99.5,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The rules, the view, the specs' helpers and the scripts touch no
      // page.
      pure: ["src/rules", "src/view", "src/testing", "tools"],
      // The specs that time the game or measure what it makes, in a folder
      // named benchmarks in any layer, and those that play many whole games,
      // without the coverage that would slow them several times over: the
      // other specs alone hold the layers to their floors.
      sim: ["src/**/benchmarks", "src/testing/long_games"],
    },
  }),
);
