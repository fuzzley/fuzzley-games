import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";

export default defineConfig(
  angularTests({
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts", "src/**/testing/**"],
    thresholds: {
      // The rules and the view are held to a floor near 100%, since each is
      // a spec's picture of a board.
      "src/rules/**": {
        statements: 100,
        branches: 95,
        functions: 100,
        lines: 100,
      },
      // Short of 100% by the throw for a square a snake must have, which
      // reading by index, to allocate nothing per frame, can't do without.
      "src/view/**": {
        statements: 99,
        branches: 95,
        functions: 100,
        lines: 100,
      },
      "src/app/**": {
        statements: 99,
        branches: 98,
        functions: 100,
        lines: 99,
      },
      // Defensive null and typed-array index fallbacks in the painters keep
      // branch coverage in the mid-80s.
      "src/scene/**": {
        statements: 98,
        branches: 85,
        functions: 100,
        lines: 99,
      },
      // Short of 100% by the `import.meta.main` CLI entrypoints.
      "tools/**": {
        statements: 93,
        branches: 90,
        functions: 98,
        lines: 93,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The rules, view and tools touch no page. The specs' helpers stay with
      // `dom`, as they set the game up in Angular's TestBed.
      pure: ["src/rules", "src/view", "tools"],
    },
  }),
);
