import { angular, scripts, templates, tests, typescript } from "@fz/dev/eslint";
import { defineConfig } from "eslint/config";

export default defineConfig(
  typescript({
    root: import.meta.dirname,
    files: [
      "src/**/*.ts",
      "vite.config.ts",
      "vitest.config.ts",
      "tools/**/*.ts",
    ],
  }),
  angular({ files: ["src/**/*.ts"], prefix: "app" }),
  templates({ files: ["src/**/*.html"] }),
  // A row's fuzzball holds props drawn for it alone, which no icon holds.
  {
    files: ["src/app/component/row_mascot/row_mascot.component.html"],
    rules: { "fz-template/no-inline-svg": "off" },
  },
  tests({
    files: [
      "src/**/*.spec.ts",
      "src/app/testing/**/*.ts",
      "src/test-setup.ts",
      "tools/**/*.spec.ts",
    ],
  }),
  scripts({
    files: ["tools/*.mjs", "eslint.config.js", "stylelint.config.js"],
  }),
);
