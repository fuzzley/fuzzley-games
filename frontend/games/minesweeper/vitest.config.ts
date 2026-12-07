import { angularTests } from "@fz/dev/vitest";
import { defineConfig } from "vitest/config";

export default defineConfig(
  angularTests({
    include: ["src/**/*.ts", "tools/**/*.mjs"],
    exclude: ["src/main.ts", "src/**/testing/**"],
    thresholds: {
      // The rules are held to a floor near 100%, since each is a spec's
      // picture of a field.
      "src/rules/**": {
        statements: 100,
        branches: 95,
        functions: 100,
        lines: 100,
      },
      // The shell is held a little under where it stands, so a feature
      // without specs fails the run.
      "src/app/**": {
        statements: 98,
        branches: 90,
        functions: 100,
        lines: 99,
      },
    },
    projects: {
      root: import.meta.dirname,
      // The rules and the scripts touch no page, but for the layout check's
      // inspection, whose spec opts into jsdom. The specs' helpers stay with
      // `dom`, as some configure Angular's TestBed.
      pure: ["src/rules", "tools"],
    },
  }),
);
