import {
  angular,
  phaser,
  scripts,
  templates,
  tests,
  typescript,
} from "@fz/dev/eslint";
import { defineConfig } from "eslint/config";

export default defineConfig(
  typescript({
    root: import.meta.dirname,
    files: ["src/**/*.ts", "vitest.config.ts"],
  }),
  // Everything the library defines carries fz, so it never collides with an
  // app's own `app-` components.
  angular({ files: ["src/**/*.ts"], prefix: "fz" }),
  templates({ files: ["src/**/*.html"] }),
  tests({ files: ["src/**/*.spec.ts", "src/test-setup.ts"] }),
  scripts({ files: ["eslint.config.js", "stylelint.config.js"] }),
  phaser({
    files: [
      "src/host/**/*.ts",
      "src/scene/**/*.ts",
      "src/sound/**/*.ts",
      "src/testing/**/*.ts",
    ],
  }),
  {
    // The pure entries are for a game's code that knows no Phaser and no
    // framework, so they import nothing but each other. @fz/dev's
    // phaserGameLayers() lets a game's view take the same entries
    // (PURE_PHASER_ENTRIES in lib/dev/src/eslint.ts), so the two lists change
    // together.
    files: [
      "src/insets/**/*.ts",
      "src/color/**/*.ts",
      "src/layout/**/*.ts",
      "src/shapes/**/*.ts",
    ],
    ignores: ["**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "phaser",
                "@angular/*",
                "@fz/*",
                "rxjs",
                "rxjs/*",
                "../*",
                "!../insets",
                "!../color",
                "!../layout",
                "!../shapes",
                // An entry through its index alone, never its files.
                "../*/*",
              ],
              message:
                "The pure entries import nothing but each other, so code with no Phaser can take them.",
            },
          ],
        },
      ],
    },
  },
  {
    // The fuzzball drawn in the shapes' commands is a pure entry too, which
    // a game's view takes as it takes the others, so it imports nothing but
    // the shapes and the fuzzball's own shapes, from @fz/style.
    files: ["src/fuzzball/**/*.ts"],
    ignores: ["**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "phaser",
                "@angular/*",
                "@fz/*",
                "!@fz/style",
                "@fz/style/*",
                "!@fz/style/fuzzball",
                "rxjs",
                "rxjs/*",
                "../*",
                "!../shapes",
                // An entry through its index alone, never its files.
                "../*/*",
              ],
              message:
                "The fuzzball's entry imports nothing but the shapes and @fz/style's fuzzball, so code with no Phaser can take it.",
            },
          ],
        },
      ],
    },
  },
  {
    // What a brick game draws a brick with is a pure entry too, drawn above
    // the shapes, the colors and the fuzzball, which a game's view takes as
    // it takes the others, so it imports nothing but those three.
    files: ["src/bricks/**/*.ts"],
    ignores: ["**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "phaser",
                "@angular/*",
                "@fz/*",
                "rxjs",
                "rxjs/*",
                "../*",
                "!../color",
                "!../fuzzball",
                "!../shapes",
                // An entry through its index alone, never its files.
                "../*/*",
              ],
              message:
                "The bricks' entry imports nothing but the shapes, the colors and the fuzzball, so code with no Phaser can take it.",
            },
          ],
        },
      ],
    },
  },
  {
    // What measures the page for a canvas knows no Phaser and no framework,
    // so the host and the canvas both take it. It reads the page, so it is
    // no pure entry, and a game's view, which reads none, can't take it.
    files: ["src/measure/**/*.ts"],
    ignores: ["**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "phaser",
                "@angular/*",
                "@fz/*",
                "rxjs",
                "rxjs/*",
                "../canvas",
                "../host",
                "../scene",
                "../sound",
                "../testing",
                // An entry through its index alone, never its files.
                "../*/*",
              ],
              message:
                "The measure entry knows no Phaser and no framework, and nothing of the entries built on it, so the host and the canvas both take it.",
            },
          ],
        },
      ],
    },
  },
  {
    // What paints the shapes' commands on a canvas knows no Phaser and no
    // framework, so the scene and the shell both take it. It makes canvases,
    // which reads the page, so it is no pure entry, and a game's view, which
    // paints nothing, can't take it. Of the library it takes only the
    // insets, the colors, the layout and the shapes.
    files: ["src/paint/**/*.ts"],
    ignores: ["**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "phaser",
                "@angular/*",
                "@fz/*",
                "rxjs",
                "rxjs/*",
                "../*",
                "!../insets",
                "!../color",
                "!../layout",
                "!../shapes",
                // An entry through its index alone, never its files.
                "../*/*",
              ],
              message:
                "The paint entry knows no Phaser and no framework, and of the library only the insets, the colors, the layout and the shapes, so the scene and the shell both take it.",
            },
          ],
        },
      ],
    },
  },
  {
    // A test setup imports the testing entry before installHeadlessPhaser()
    // has given Phaser the page it needs to load, so the entry takes Phaser,
    // and the entries that load it, by type alone, and loads Phaser with
    // import() where it needs a class. Its pure helpers keep a fence of
    // their own, below, which this block leaves to them.
    files: ["src/testing/**/*.ts"],
    ignores: ["**/*.spec.ts", "src/testing/pure/**"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "phaser",
                "../host",
                "../host/*",
                "../scene",
                "../scene/*",
                "../sound",
                "../sound/*",
              ],
              allowTypeImports: true,
              message:
                "The testing entry imports Phaser, and the entries that load it, by type, or Phaser with import() where it needs a class.",
            },
          ],
        },
      ],
    },
  },
  {
    // The specs' pure helpers are for a game's specs that run in Node, with
    // no page, so they import nothing but the pure entries.
    files: ["src/testing/pure/**/*.ts"],
    ignores: ["**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "phaser",
                "@angular/*",
                "@fz/*",
                "rxjs",
                "rxjs/*",
                "vitest",
              ],
              message:
                "The specs' pure helpers import nothing but the pure entries, so a spec in Node can take them.",
            },
            {
              // Outside this folder, a pure entry through its index alone:
              // never "..", the testing entry, which takes Angular and Vitest.
              regex: "^\\.\\.(?:/(?!\\.\\./(insets|color|layout|shapes)$)|$)",
              message:
                "The specs' pure helpers import nothing but the pure entries, so a spec in Node can take them.",
            },
          ],
        },
      ],
    },
  },
  {
    // A host, a scene and its sounds run in any app, Angular or not.
    files: ["src/host/**/*.ts", "src/scene/**/*.ts", "src/sound/**/*.ts"],
    ignores: ["**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@angular/*",
                "rxjs",
                "rxjs/*",
                "../canvas",
                "../canvas/*",
                "../testing",
                "../testing/*",
              ],
              message:
                "The host, the scene helpers and the sound player know no framework, and nothing of the canvas built on them.",
            },
          ],
        },
      ],
    },
  },
  {
    // The canvas loads Phaser only once it first needs a host, so an app that
    // loads its scene with import() keeps Phaser out of its first download.
    files: ["src/canvas/**/*.ts"],
    ignores: ["**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "phaser",
                "../host",
                "../host/*",
                "../scene",
                "../scene/*",
                "../sound",
                "../sound/*",
              ],
              allowTypeImports: true,
              message:
                "The canvas imports Phaser's entries by type, or with import() when it first needs a host.",
            },
          ],
        },
      ],
    },
  },
);
