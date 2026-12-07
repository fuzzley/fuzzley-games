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

/** Coverage threshold map spanning every helper on `HELD_AS_RULES`, empty when none are listed. */
const HELD_AS_RULES_THRESHOLDS =
  HELD_AS_RULES.length === 0
    ? {}
    : {
        [HELD_AS_RULES.length === 1
          ? (HELD_AS_RULES[0] ?? "")
          : `{${HELD_AS_RULES.join(",")}}`]: PURE_FLOOR,
      };

export default defineConfig(
  angularTests({
    // The specs' helpers in src/testing/ but those held at the rules' floor
    // below, and the scripts, are measured with no floor, so what of them
    // goes untested shows. A helper in a testing folder within a layer is
    // held to the layer's floor.
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts"],
    thresholds: {
      "src/rules/**": PURE_FLOOR,
      "src/view/**": PURE_FLOOR,
      // The players and the checks the certificates, the floors and the
      // marks are found and held with, and the run the scripts keep, held
      // as the rules are, at their floor.
      ...HELD_AS_RULES_THRESHOLDS,
      // The scene and the shell at Brick Fuzz Pop's floors, so a part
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
      // page, but for the layout check's inspection, which its spec runs in
      // jsdom.
      pure: ["src/rules", "src/view", "src/testing", "tools"],
      // The specs that replay every level's certificates, hold the careless
      // player to its floors, check every level, time the flight, and check
      // First bounce's pinned rally marks, without the coverage that would slow them several times over: the other specs alone hold
      // the rules and the helpers to their floor.
      sim: [
        "src/rules/levels/every_level",
        "src/rules/levels/every_floor",
        "src/rules/levels/every_check",
        "src/rules/flight/benchmarks",
        "src/testing/as_sketched",
      ],
    },
  }),
);
