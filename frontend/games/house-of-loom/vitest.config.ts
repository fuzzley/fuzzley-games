import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";
import { HELD_AS_RULES } from "./eslint.config.js";

/** The floor of the rules and the view, near 100%, since each is a spec's picture of a look, a room or a visit, a little under their figures. */
const PURE_FLOOR = {
  statements: 100,
  branches: 97,
  functions: 100,
  lines: 100,
};

export default defineConfig(
  angularTests({
    // The specs' helpers but those held at the rules' floor below, and the
    // scripts, are measured with no floor, so what of them goes untested
    // shows.
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts"],
    // A floor over a folder with no file yet holds nothing, and holds its
    // first file the moment it is written.
    thresholds: {
      "src/rules/**": PURE_FLOOR,
      "src/view/**": PURE_FLOOR,
      // The specs' helpers held as the rules are, at the rules' floor, each
      // from the change that adds it to the list in eslint.config.js.
      ...Object.fromEntries(HELD_AS_RULES.map((file) => [file, PURE_FLOOR])),
      // The scene and the shell a little under their figures, so a part
      // without specs fails the run.
      "src/scene/**": {
        statements: 99.5,
        branches: 99,
        functions: 100,
        lines: 99.5,
      },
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
      // page.
      pure: ["src/rules", "src/view", "src/testing", "tools"],
      // The specs that hold the judge to the sketch's goldens, play every
      // visit with the solver, and time what a tap runs, in a folder named
      // benchmarks in any layer, without the coverage that would slow them
      // several times over: the other specs alone hold the rules and the
      // view to their floor. `test:coverage` runs them with
      // `--passWithNoTests` while none is written, which passes a run that
      // finds no spec there and never one in which a spec fails; the change
      // that writes the first drops it, so a `sim` run that finds no spec
      // fails.
      sim: [
        "src/rules/visits/golden",
        "src/rules/visits/every_visit",
        "src/**/benchmarks",
      ],
    },
  }),
);
