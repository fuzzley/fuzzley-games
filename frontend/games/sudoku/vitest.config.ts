import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";

export default defineConfig(
  angularTests({
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts", "src/**/testing/**"],
    thresholds: {
      // The rules are held to a floor near 100%, since each is a spec's
      // picture of a grid.
      "src/rules/**": {
        statements: 100,
        branches: 97,
        functions: 100,
        lines: 100,
      },
      // The shell is held a little under where it stands, so a feature
      // without specs fails the run.
      "src/app/**": {
        statements: 98,
        branches: 94,
        functions: 100,
        lines: 100,
      },
      // The tools' floors sit lower because Chrome and Vite worker wiring
      // runs only in the real scripts.
      "tools/**": {
        statements: 23,
        branches: 16,
        functions: 16,
        lines: 24,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The rules and tools touch no page. The specs' helpers stay with `dom`,
      // as some hand the game Angular's providers.
      pure: ["src/rules", "tools"],
      // The checks of every puzzle in the bank, without the coverage that
      // would slow them several times over: the other rules specs alone
      // hold the rules to their floor.
      sim: ["src/rules/puzzles/bank"],
    },
  }),
);
