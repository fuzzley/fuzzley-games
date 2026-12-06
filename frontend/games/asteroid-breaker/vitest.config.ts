import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";
import { SCRIPT_HELPERS } from "./eslint.config.js";

/** The floor of the rules and the view, near 100%, since each is a spec's picture of a field. */
const PURE_FLOOR = {
  statements: 100,
  branches: 95,
  functions: 100,
  lines: 100,
};

/** The glob matching every helper in `src/testing/` held as the rules are, from `eslint.config.js`. */
const HELD_AS_RULES_GLOB =
  SCRIPT_HELPERS.length === 1
    ? (SCRIPT_HELPERS[0] ?? "")
    : `{${SCRIPT_HELPERS.join(",")}}`;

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
        branches: 95,
        functions: 100,
        lines: 100,
      },
      // The scene and the shell a little under what their specs reach, so a
      // part without specs fails the run; raised as they rise.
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
      // page, but for the helpers that run the scene or read a page, whose
      // spec, where one has its own, sets jsdom in its first line.
      pure: ["src/rules", "src/view", "src/testing", "tools"],
      // The specs that play every wave or lay every wave out, and the
      // autopilot's that play whole waves, without the coverage that would
      // triple their time: the other rules specs alone hold the rules to
      // their floor.
      sim: [
        "src/rules/waves/every_wave",
        "src/rules/waves/every_endless_wave",
        "src/rules/waves/whole_waves",
        "src/rules/field/every_layout",
      ],
    },
  }),
);
