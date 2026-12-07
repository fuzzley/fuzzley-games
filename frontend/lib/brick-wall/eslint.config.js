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
import { defineConfig, globalIgnores } from "eslint/config";

// The specs' helpers held as the rules are, such as those a game's scripts
// load, which Node runs as it runs the rules: a game's lint reads only its
// own import of one, so what holds it to the rules' fence and their exact
// arithmetic is this list. Each is named by the change that writes it, since
// the list takes no glob and refuses a file that isn't there. A file of
// src/testing/ off this list is held only to `pureTestingHelpers()` below.
/** @type {readonly string[]} */
export const HELD_AS_RULES = [
  "src/testing/solver.ts",
  "src/testing/careless.ts",
  "src/testing/wall_score.ts",
];

export default defineConfig(
  // The report `yarn test:coverage` writes.
  globalIgnores(["coverage/"]),
  typescript({
    root: import.meta.dirname,
    files: ["src/**/*.ts", "vitest.config.ts"],
  }),
  // Everything the library defines carries fz, so it never collides with a
  // game's own `app-` components.
  angular({ files: ["src/**/*.ts"], prefix: "fz" }),
  // Fast-forward fills a button of a game's bar, which takes it by an
  // attribute (`button[fzFastForward]`), as @fz/game-ui's Pause and Sound
  // do, so its selector is named as a directive's.
  {
    files: ["src/app/fast_forward/fast_forward.component.ts"],
    rules: {
      "@angular-eslint/component-selector": [
        "error",
        { type: "attribute", prefix: "fz", style: "camelCase" },
      ],
    },
  },
  templates({ files: ["src/**/*.html"] }),
  tests({
    files: ["src/**/*.spec.ts", "src/testing/**/*.ts", "src/test-setup.ts"],
  }),
  phaser({ files: ["src/scene/**/*.ts"] }),
  scripts({
    files: ["tools/**/*.mjs", "eslint.config.js", "stylelint.config.js"],
  }),
  // Placed before `phaserGameLayers()` so `HELD_AS_RULES` files take the
  // rules' fence instead while other `src/testing/` helpers take Angular by
  // type alone.
  pureTestingHelpers(),
  // The library is laid out in a game's layers and fenced as a game's are,
  // each importing only the layers below it, the rules and the view reading
  // only what they are handed. The rules, and the helpers held as they are,
  // keep to arithmetic every engine rounds alike, so a game's replays hold
  // in every browser.
  phaserGameLayers({
    heldAsRules: { root: import.meta.dirname, files: HELD_AS_RULES },
    exact: true,
  }),
);
