import {
  angular,
  phaser,
  phaserGameLayers,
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
  templates({ files: ["src/**/*.html"] }),
  // How to play draws its three diagrams in the page's palette, each a
  // picture with a name, which no icon is.
  {
    files: ["src/app/help/help.component.html"],
    rules: { "fz-template/no-inline-svg": "off" },
  },
  // The bar's template leaves the buttons Fast-forward and Skip fill empty,
  // as it does Pause's and Sound's, which the rule can't see. The list
  // replaces templates()' own, so it names Pause and Sound again, for the
  // bar's template alone.
  {
    files: ["src/app/bar/bar.component.html"],
    rules: {
      "@angular-eslint/template/elements-content": [
        "error",
        {
          allowList: ["fzBarPause", "fzBarSound", "fzFastForward", "appSkip"],
        },
      ],
    },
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
  // The specs' helpers take Angular by type alone, so they declare nothing
  // Analog's plugin must compile: every project compiles them with Vite's
  // oxc, alike, and coverage adds their runs up (`@fz/dev`'s
  // `angularTests({ projects })`, in its `src/vitest.ts`). The helpers held
  // as the rules are hold to the rules' fence instead.
  {
    files: ["src/testing/**/*.ts"],
    ignores: ["**/*.spec.ts", ...HELD_AS_RULES],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@angular/*"],
              allowTypeImports: true,
              message:
                "The specs' helpers take Angular by type alone, since every project compiles them with oxc rather than Analog's plugin.",
            },
          ],
        },
      ],
    },
  },
);
