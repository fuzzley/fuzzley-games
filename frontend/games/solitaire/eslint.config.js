import {
  angular,
  phaser,
  scripts,
  templates,
  tests,
  typescript,
} from "@fz/dev/eslint";
import { defineConfig } from "eslint/config";

const UI_PHASER_FENCE = [
  {
    group: [
      "/phaser",
      "/phaser/*",
      "@/engine/render/phaser/*",
      "@/engine/board/*",
    ],
    message:
      "Only src/ui/app/catalog/board_catalog.ts may import Phaser or engine/board; the shell loads it lazily through import() so Phaser stays out of the first download.",
  },
  {
    group: [
      "**/board_catalog",
      "@fz/phaser/host",
      "@fz/phaser/scene",
      "@fz/phaser/sound",
    ],
    allowTypeImports: true,
    message:
      "Load board_catalog lazily through import() and take Phaser host/scene types only, so Phaser stays out of the shell's first download.",
  },
];

/**
 * The rules pages load the first time a page that quotes them opens, through
 * LOAD_GAME_DOCUMENTATION's import(), so none is in the first download.
 */
const DOCS_FENCE = {
  group: ["**/game_documentation_data", "**/*_docs"],
  allowTypeImports: true,
  message:
    "Load the rules pages through LOAD_GAME_DOCUMENTATION, which imports them lazily, so they stay out of the shell's first download.",
};

/**
 * The specs and their helpers, which ship in no chunk, so the shell's fences
 * leave them free to deal a real game or build its board.
 */
const SPECS = ["src/**/*.spec.ts", "src/**/testing/**/*.ts"];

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
  angular({ files: ["src/ui/**/*.ts"], prefix: "app" }),
  templates({ files: ["src/ui/**/*.html"] }),
  // The settings draw each deck's preview, the tops of two of its cards,
  // from the deck's own data, which no icon holds.
  {
    files: ["src/ui/app/settings/settings_drawer.component.html"],
    rules: { "fz-template/no-inline-svg": "off" },
  },
  {
    // The preset fences off a relative path into a testing folder; the `@/`
    // alias reaches one too, so the code may take neither.
    files: ["src/**/*.ts"],
    ignores: [...SPECS, "src/test-setup.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@fz/*/testing", "@fz/*/testing/*"],
              message: "A library's testing helpers are for tests only.",
            },
            {
              regex: "^(?:\\.{1,2}|@)/(?:.*/)?testing(?:/|$)",
              message: "A testing folder's helpers are for tests only.",
            },
          ],
        },
      ],
    },
  },
  tests({ files: [...SPECS, "src/test-setup.ts", "tools/**/*.spec.ts"] }),
  scripts({
    files: ["tools/**/*.mjs", "eslint.config.js", "stylelint.config.js"],
  }),
  phaser({ files: ["src/engine/render/phaser/**/*.ts"] }),
  // --- Engine tier boundaries ---
  //
  // Each tier may depend only on the ones below it:
  //
  //   games/*             rules, scoring, deal, layout, zones, gestures
  //   engine/board        joins a table game to the Phaser board scene
  //     -> engine/tableau   solitaire-family runtime: zones, moves, undo, view
  //     -> engine/render    view contract, layout maths, input, Phaser adapter
  //     -> engine/core      cards, piles, decks, shuffling
  //
  // Games and engine/board sit side by side: neither names the other, and the
  // shell's catalog folder is where a game meets its board.
  {
    // The bottom tier: card and pile mechanics, free of any framework.
    files: ["src/engine/core/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/engine/board/*",
                "@/engine/render/*",
                "@/engine/tableau/*",
                "@/games/*",
                "@/ui/*",
                "/phaser",
                "@angular/*",
                "rxjs",
                "rxjs/*",
              ],
              message:
                "engine/core is the bottom tier: no rendering, no game rules, no frameworks.",
            },
            {
              // As engine/tableau's: @fz/core's entries, and no other library.
              group: ["@fz/*", "!@fz/core"],
              message:
                "engine/core takes no library but @fz/core, which needs no framework.",
            },
          ],
        },
      ],
    },
  },
  {
    // The render tier minus its Phaser adapter, kept free of Phaser so it can
    // be tested without mocks.
    files: ["src/engine/render/**/*.ts"],
    ignores: ["src/engine/render/phaser/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "/phaser",
                "@/engine/board/*",
                "@/engine/render/phaser/*",
                "@/engine/tableau/*",
                "@/games/*",
                "@/ui/*",
                "@angular/*",
                "rxjs",
                "rxjs/*",
              ],
              message:
                "engine/render sits below games and below the Phaser adapter: no Phaser, no game, no framework.",
            },
          ],
        },
      ],
    },
  },
  {
    // The Phaser adapter may name Phaser, and nothing above it: not even the
    // tableau runtime beside it, whose data reaches it through BoardScene's
    // options.
    files: ["src/engine/render/phaser/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/engine/board/*",
                "@/engine/tableau/*",
                "@/games/*",
                "@/ui/*",
                "@angular/*",
                "rxjs",
                "rxjs/*",
              ],
              message:
                "The Phaser adapter draws whatever it is handed: no tableau runtime, no game, no UI, no reactive library.",
            },
          ],
        },
      ],
    },
  },
  {
    // The solitaire-family runtime, which may use the render tier's contracts
    // but must never name a game.
    files: ["src/engine/tableau/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "/phaser",
                "@/engine/board/*",
                "@/engine/render/phaser/*",
                "@/games/*",
                "@/ui/*",
                "@angular/*",
                "rxjs",
                "rxjs/*",
              ],
              message:
                "engine/tableau runs any solitaire: no game, no renderer backend, no UI, and no reactive library — every game inherits this tier, so a dependency here is a dependency of all of them.",
            },
            {
              // @fz/* names a library's package and refuses its entries with
              // it, so @fz/core taken back lets its entries in, as the rules'
              // fence of a game drawn in layers does.
              group: ["@fz/*", "!@fz/core"],
              message:
                "engine/tableau takes no library but @fz/core, which needs no framework.",
            },
          ],
        },
      ],
    },
  },
  {
    // Joins the tableau runtime to the Phaser adapter, which no tier below may
    // do, to build the board scene any table game is drawn on.
    files: ["src/engine/board/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/games/*", "@/ui/*", "@angular/*", "rxjs", "rxjs/*"],
              message:
                "engine/board draws any table game: no game, no UI, no reactive library.",
            },
          ],
        },
      ],
    },
  },
  {
    // Games sit at the top of the engine, but below the application shell,
    // and know nothing of the renderer: the board that draws them is built in
    // engine/board.
    files: ["src/games/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/ui/*", "@angular/*", "rxjs", "rxjs/*"],
              message:
                "A game must not depend on the Angular shell that happens to host it, nor on a reactive library: a game publishes with the engine's own event emitter, and the shell adapts at its own boundary.",
            },
            {
              group: [
                "/phaser",
                "@/engine/render/phaser/*",
                "@/engine/board/*",
              ],
              message:
                "A game is drawn by whatever board it is handed: engine/board builds the Phaser one, and the shell's catalog joins the two.",
            },
            {
              // As engine/tableau's: @fz/core's entries, and no other library.
              group: ["@fz/*", "!@fz/core"],
              message:
                "A game's rules take no library but @fz/core, which needs no framework.",
            },
          ],
        },
      ],
    },
  },
  {
    // The catalog folder is the only part of the shell that names a game, so
    // adding one touches that folder and nothing else in the shell.
    files: ["src/ui/**/*.ts"],
    ignores: ["src/ui/app/catalog/**/*.ts", ...SPECS],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/games/*"],
              message:
                "Only src/ui/app/catalog names a game. Reach it through the catalog there instead.",
            },
            ...UI_PHASER_FENCE,
            DOCS_FENCE,
          ],
        },
      ],
    },
  },
  {
    // Only board_catalog.ts joins a dealt game to the Phaser board; the other
    // catalog modules stay free of Phaser so the shell's first download is too.
    files: ["src/ui/app/catalog/**/*.ts"],
    ignores: [
      "src/ui/app/catalog/board_catalog.ts",
      "src/ui/app/catalog/game_documentation_data.ts",
      ...SPECS,
    ],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [...UI_PHASER_FENCE, DOCS_FENCE],
        },
      ],
    },
  },
  {
    // The one module that gathers the rules pages, which loads lazily itself.
    files: ["src/ui/app/catalog/game_documentation_data.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: UI_PHASER_FENCE,
        },
      ],
    },
  },
  {
    // The engine's own tests are held to the engine's boundary, and play on
    // `src/testing/fake_table` rather than a real game.
    files: ["src/engine/**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/games/*"],
              message:
                "An engine spec must not name a game. Drive the engine with src/testing/fake_table instead, and if it cannot express what you need, extend the fixture.",
            },
          ],
        },
      ],
    },
  },
);
