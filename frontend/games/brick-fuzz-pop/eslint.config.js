import {
  angular,
  phaser,
  phaserGameLayers,
  pureTestingHelpers,
  scripts,
  templates,
  tests,
  typescript,
} from "@fz/dev/eslint";
import { defineConfig } from "eslint/config";

// The specs' helpers held as the rules are: the solver, the careless player
// and the measure of a wall the certificates and the floors are found with,
// and what the scripts load through Vite.
// Node runs them as it runs the rules, and a certificate found in Node holds
// in every browser only if they keep to the same exact arithmetic. A file
// of src/testing/ off this list is held only to the helpers' fence below.
/** @type {readonly string[]} */
export const HELD_AS_RULES = [
  "src/testing/solver.ts",
  "src/testing/casual.ts",
  "src/testing/wall_score.ts",
  "src/testing/kept_run.ts",
  "src/testing/script_api.ts",
  "src/testing/certify_api.ts",
  "src/testing/report_api.ts",
  "src/testing/screenshot_api.ts",
];

export default defineConfig(
  typescript({
    root: import.meta.dirname,
    files: [
      "src/**/*.ts",
      "tools/**/*.ts",
      "vite.config.ts",
      "vitest.config.ts",
    ],
  }),
  angular({ files: ["src/**/*.ts"], prefix: "app" }),
  // The bar's Drop fills a button of the bar's own, which takes it by an
  // attribute (`button[appDrop]`), as @fz/game-ui's Pause and Sound and
  // @fz/brick-wall's Fast-forward do, so its selector is named as a
  // directive's.
  {
    files: ["src/app/bar/drop.component.ts"],
    rules: {
      "@angular-eslint/component-selector": [
        "error",
        { type: "attribute", prefix: "app", style: "camelCase" },
      ],
    },
  },
  // The bar's template leaves the buttons Fast-forward and Drop fill empty,
  // as it does Pause's and Sound's, which the rule can't see.
  templates({
    files: ["src/**/*.html"],
    elementsContentAllowList: ["fzFastForward", "appDrop"],
  }),
  tests({
    files: [
      "src/**/*.spec.ts",
      "src/**/testing/**/*.ts",
      "src/test-setup.ts",
      "tools/**/*.spec.ts",
    ],
  }),
  phaser({ files: ["src/scene/**/*.ts"] }),
  scripts({
    files: ["tools/**/*.mjs", "eslint.config.js", "stylelint.config.js"],
  }),
  // Placed before `phaserGameLayers()` so `heldAsRules` overrides it on
  // `HELD_AS_RULES` while non-held `src/testing/**/*.ts` helpers take Angular
  // by type alone.
  pureTestingHelpers(),
  // Each layer imports only the layers below it, and the same layer of
  // @fz/brick-wall and those below it, and the rules and the view read only
  // what they are handed. The rules, and the helpers held as they are, keep
  // to arithmetic every engine rounds alike, so a certificate found in Node
  // holds in every browser; the messages speak of the rules and the view
  // alone.
  phaserGameLayers({
    layered: ["@fz/brick-wall"],
    heldAsRules: { root: import.meta.dirname, files: HELD_AS_RULES },
    exact: true,
  }),
);
