import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";
import { HELD_AS_RULES } from "./eslint.config.js";

/** The floor of the rules and the view, near 100%, a little under their figures. */
const PURE_FLOOR = {
  statements: 100,
  branches: 97,
  functions: 100,
  lines: 100,
};

export default defineConfig(
  angularTests({
    // The specs' helpers and the scripts are measured with no floor, so what
    // of them goes untested shows, but for the helpers held as the rules are
    // (eslint.config.js), which keep the rules' floor.
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    // A floor over a folder with no file yet holds nothing, and holds its
    // first file the moment it is written.
    thresholds: {
      "src/rules/**": PURE_FLOOR,
      ...Object.fromEntries(HELD_AS_RULES.map((file) => [file, PURE_FLOOR])),
      "src/view/**": PURE_FLOOR,
      // The shell a little under its figures, so a piece without specs fails
      // the run.
      "src/app/**": {
        statements: 99,
        branches: 97.5,
        functions: 99,
        lines: 99.5,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The rules, the view, the specs' helpers and the scripts touch no
      // page; the shell's specs run in `dom`.
      pure: ["src/rules", "src/view", "src/testing", "tools"],
    },
  }),
);
