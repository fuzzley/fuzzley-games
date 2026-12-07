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

// The specs' helpers held as the rules are: those the certificates and the
// floors are found with, and what the scripts load through Vite. Node runs
// them as it runs the rules, and a certificate found in Node holds in every
// browser only if they keep to the same exact arithmetic. Each is named by
// the change that writes it, since the list takes no glob and refuses a file
// that isn't there. A file of src/testing/ off this list is held only to the
// helpers' fence below.
/** @type {readonly string[]} */
export const HELD_AS_RULES = [
  "src/testing/line_play.ts",
  "src/testing/wall_score.ts",
  "src/testing/blind.ts",
  "src/testing/sweet_spot.ts",
  "src/testing/rally_mark.ts",
  "src/testing/certify_api.ts",
  "src/testing/report_api.ts",
  "src/testing/kept_run.ts",
  "src/testing/script_api.ts",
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
  // The bar's Skip fills a button of the bar's own, which takes it by an
  // attribute (`button[appSkip]`), as @fz/game-ui's Pause and Sound and
  // @fz/brick-wall's Fast-forward do, so its selector is named as a
  // directive's.
  {
    files: ["src/app/bar/skip.component.ts"],
    rules: {
      "@angular-eslint/component-selector": [
        "error",
        { type: "attribute", prefix: "app", style: "camelCase" },
      ],
    },
  },
  templates({
    files: ["src/**/*.html"],
    // The bar leaves the buttons Fast-forward and Skip fill empty, as it does
    // Pause and Sound, which the rule can't see from the bar's template.
    elementsContentAllowList: ["fzFastForward", "appSkip"],
  }),
  // How to play draws its three diagrams in the page's palette, each a
  // picture with a name, which no icon is.
  {
    files: ["src/app/help/help.component.html"],
    rules: { "fz-template/no-inline-svg": "off" },
  },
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
  // Before phaserGameLayers() so the rules' fence overrides it on HELD_AS_RULES.
  pureTestingHelpers(),
  // Each layer imports only the layers below it, and the same layer of
  // @fz/brick-wall and those below it, and the rules and the view read only
  // what they are handed. The rules, and the helpers held as they are, keep
  // to arithmetic every engine rounds alike, so a certificate found in Node
  // holds in every browser.
  phaserGameLayers({
    layered: ["@fz/brick-wall"],
    heldAsRules: { root: import.meta.dirname, files: HELD_AS_RULES },
    exact: true,
  }),
);
