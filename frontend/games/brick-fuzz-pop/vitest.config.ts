import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";
import { HELD_AS_RULES } from "./eslint.config.js";

/** The floor of the rules and the view, near 100%, since each is a spec's picture of a field. */
const PURE_FLOOR = {
  statements: 100,
  branches: 95,
  functions: 100,
  lines: 100,
};

/** The glob matching every helper in `src/testing/` held as the rules are, from `eslint.config.js`. */
const HELD_AS_RULES_GLOB =
  HELD_AS_RULES.length === 1
    ? (HELD_AS_RULES[0] ?? "")
    : `{${HELD_AS_RULES.join(",")}}`;

export default defineConfig(
  angularTests({
    // The specs' helpers in src/testing/ but those held at the floor below,
    // and the scripts, are measured with no floor, so what of them goes
    // untested shows. A helper in a testing folder within a layer is held to
    // the layer's floor.
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts"],
    thresholds: {
      "src/rules/**": PURE_FLOOR,
      "src/view/**": PURE_FLOOR,
      // The specs' helpers held as the rules are, from `eslint.config.js`, a
      // little under their figures.
      [HELD_AS_RULES_GLOB]: {
        statements: 98,
        branches: 96,
        functions: 100,
        lines: 98,
      },
      // The scene and the shell at Asteroid Breaker's floors, so a part
      // without specs fails the run.
      "src/scene/**": {
        statements: 98,
        branches: 92,
        functions: 100,
        lines: 99,
      },
      "src/app/**": {
        statements: 98,
        branches: 97,
        functions: 97,
        lines: 98,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The rules, the view, the specs' helpers and the scripts touch no
      // page.
      pure: ["src/rules", "src/view", "src/testing", "tools"],
      // The specs that replay every level's certificates and hold the
      // careless player to its floors, and those that time the flight,
      // without the coverage that would slow them several times over: the
      // other rules specs alone hold the rules to their floor.
      sim: [
        "src/rules/levels/every_level",
        "src/rules/levels/every_floor",
        "src/rules/flight/benchmarks",
      ],
    },
  }),
);
