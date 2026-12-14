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
  // without Analog's plugin, so they take Angular by type alone.
  pureTestingHelpers(),
  // Each layer imports only the layers below it, and the rules and the view
  // read only what they are handed. The view takes the fuzzball of
  // @fz/style, its faces among them. The rules keep to arithmetic every
  // engine rounds alike, so a game played in Node plays alike in every
  // browser.
  phaserGameLayers({ viewAllows: ["@fz/style/fuzzball"], exact: true }),
);
