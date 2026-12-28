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

/**
 * What plays whole games for the specs, and what it sees by, held as the
 * rules are. `vitest.config.ts` holds them to a floor of their own.
 *
 * @type {readonly string[]}
 */
export const HELD_AS_RULES = [
  "src/testing/players/bot.ts",
  "src/testing/players/play.ts",
  "src/testing/players/players.ts",
  "src/testing/players/sight.ts",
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
  templates({ files: ["src/**/*.html"] }),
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
  // The specs' helpers in src/testing/ run in the pure project, compiled
  // without Analog's plugin, so they take Angular by type alone. It sits
  // before phaserGameLayers(), whose fence on HELD_AS_RULES overrides it.
  pureTestingHelpers(),
  // Each layer imports only the layers below it, and the rules and the view
  // read only what they are handed. The rules, and what is held as they are,
  // keep to arithmetic every engine rounds alike, so a game played in Node
  // plays alike in every browser.
  phaserGameLayers({
    exact: true,
    // The faces of the house's fuzzball, which the view's name for each
    // look of the eyes is one of.
    viewAllows: ["@fz/style/fuzzball"],
    heldAsRules: { root: import.meta.dirname, files: HELD_AS_RULES },
  }),
);
