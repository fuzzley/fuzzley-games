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

// The specs' helpers held as the rules are: what the scripts load through
// Vite, which Node runs as it runs the rules. Each is named by the change
// that writes it, since the list takes no glob and refuses a file that isn't
// there, and vitest.config.ts holds each at the rules' floor. A file of
// src/testing/ off this list is held only to `pureTestingHelpers()` below.
/** @type {readonly string[]} */
export const HELD_AS_RULES = [
  "src/testing/owned_at.ts",
  "src/testing/look_solver.ts",
  "src/testing/room_solver.ts",
  "src/testing/solver.ts",
  "src/testing/report_api.ts",
  "src/testing/kept_game.ts",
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
      "tools/**/testing/**/*.ts",
    ],
  }),
  phaser({ files: ["src/scene/**/*.ts"] }),
  scripts({
    files: ["tools/**/*.mjs", "eslint.config.js", "stylelint.config.js"],
  }),
  // Placed before phaserGameLayers() so the rules' fence overrides it on
  // HELD_AS_RULES while non-held src/testing/ helpers take Angular by type alone.
  pureTestingHelpers(),
  // Each layer imports only the layers below it, and the rules and the view
  // read only what they are handed. The view needs no `viewAllows`, its
  // fuzzball's eyes being the design's own. Nothing here is certified in one
  // engine and replayed in another, so the rules may use ordinary
  // arithmetic: `exact` is off.
  phaserGameLayers({
    heldAsRules: { root: import.meta.dirname, files: HELD_AS_RULES },
  }),
);
