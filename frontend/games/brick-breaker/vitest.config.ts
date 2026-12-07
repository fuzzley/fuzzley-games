import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";

/** The floor of the rules and the view, near 100%, since each is a spec's picture of a field. */
const PURE_FLOOR = {
  statements: 100,
  branches: 95,
  functions: 100,
  lines: 100,
};

export default defineConfig(
  angularTests({
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts", "src/**/testing/**"],
    thresholds: {
      "src/rules/**": PURE_FLOOR,
      "src/view/**": PURE_FLOOR,
      // Slightly under measured figures so new scene, shell, and tool code
      // cannot drop coverage without failing the run.
      "src/scene/**": {
        statements: 98,
        branches: 90,
        functions: 99,
        lines: 99,
      },
      "src/app/**": {
        statements: 99,
        branches: 98,
        functions: 99,
        lines: 99,
      },
      "tools/**": {
        statements: 62,
        branches: 54,
        functions: 80,
        lines: 60,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The rules, the view and the scripts touch no page. The specs'
      // helpers stay with `dom`, as some hand the game Angular's providers.
      pure: ["src/rules", "src/view", "tools"],
      // The specs that play every level, and a drawn one from many seeds,
      // without the coverage that would quadruple their time: the other
      // rules specs alone hold the rules to their floor.
      sim: ["src/rules/levels/every_level", "src/rules/levels/many_seeds"],
    },
  }),
);
