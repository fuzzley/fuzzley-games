import { angular, scripts, templates, tests, typescript } from "@fz/dev/eslint";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig(
  // The report `yarn test:coverage` writes.
  globalIgnores(["coverage/"]),
  typescript({
    root: import.meta.dirname,
    files: ["src/**/*.ts", "vitest.config.ts"],
  }),
  // Everything the library defines carries fz, so it never collides with an
  // app's own `app-` components.
  angular({ files: ["src/**/*.ts"], prefix: "fz" }),
  templates({ files: ["src/**/*.html"] }),
  // `<fz-icon>` and `<fz-fuzzball>` are the two that draw the `<svg>` every
  // other template takes from them.
  {
    files: [
      "src/fuzzball/fuzzball.component.html",
      "src/icon/icon.component.html",
    ],
    rules: { "fz-template/no-inline-svg": "off" },
  },
  tests({ files: ["src/**/*.spec.ts", "src/test-setup.ts"] }),
  scripts({ files: ["eslint.config.js", "stylelint.config.js"] }),
);
