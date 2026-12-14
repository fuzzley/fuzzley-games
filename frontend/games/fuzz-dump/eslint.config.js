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

// The players the golden games and the long games are played by, held as
// the rules are.
const HELD_AS_RULES = [
  "src/testing/players/cost.ts",
  "src/testing/players/dice.ts",
  "src/testing/players/places.ts",
  "src/testing/players/play.ts",
  "src/testing/players/players.ts",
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
  // read only what they are handed. The view takes the fuzzball of
  // @fz/style, its faces among them. The rules, and the players held as
  // they are, keep to arithmetic every engine rounds alike, so a game played
  // in Node plays alike in every browser, and the players' games and figures
  // come out the same wherever they are played.
  phaserGameLayers({
    viewAllows: ["@fz/style/fuzzball"],
    exact: true,
    heldAsRules: { root: import.meta.dirname, files: HELD_AS_RULES },
  }),
);
