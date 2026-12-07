import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";

export default defineConfig(
  angularTests({
    exclude: ["src/main.ts", "src/**/testing/**"],
    thresholds: {
      // The rules are held to a floor near 100%, since each is a spec's
      // picture of a grid.
      "src/rules/**": {
        statements: 100,
        branches: 95,
        functions: 100,
        lines: 100,
      },
      // The shell is held a little under where it stands, so a feature
      // without specs fails the run.
      "src/app/**": {
        statements: 95,
        branches: 85,
        functions: 100,
        lines: 100,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The rules touch no page. The specs' helpers stay with `dom`, as
      // some hand the game Angular's providers.
      pure: ["src/rules"],
      // The checks of every puzzle in the bank, without the coverage that
      // would slow them several times over: the other rules specs alone
      // hold the rules to their floor.
      sim: ["src/rules/puzzles/bank"],
    },
  }),
);
