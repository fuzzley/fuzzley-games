import {
  angular,
  phaser,
  scripts,
  templates,
  tests,
  typescript,
} from "@fz/dev/eslint";
import { defineConfig, globalIgnores } from "eslint/config";

/** @import { Config } from "eslint/config" */
/** @import { RestrictedImportPattern } from "@fz/dev/eslint" */

const NO_FRAMEWORKS = ["phaser", "@angular/*", "@fz/*", "rxjs", "rxjs/*"];
const PURE_BASE = ["insets", "color", "layout", "shapes"];
// The pure entries a game's view can import, kept in sync with
// PURE_PHASER_ENTRIES in @fz/dev/eslint.
const PURE_ALL = [...PURE_BASE, "fuzzball", "bricks"];
const PHASER_ALLOWED = [
  ...PURE_ALL,
  "measure",
  "paint",
  "host",
  "scene",
  "sound",
  "shapes/packing",
];

/**
 * Returns a regex matching relative imports leaving a folder except `allowed`.
 *
 * @param {readonly string[]} allowed
 * @param {number} [levels]
 * @returns {string}
 */
function outside(allowed, levels = 1) {
  const up = Array.from({ length: levels }, () => "\\.\\.").join("/");
  const escaped = allowed.map((entry) =>
    entry.replaceAll(/[\\^$.*+?()[\]{}|]/g, "\\$&"),
  );
  return `^${up}(?:/(?!(${escaped.join("|")})$)|$)`;
}

/**
 * Returns a `@typescript-eslint/no-restricted-imports` block for `files`.
 *
 * @param {readonly string[]} files
 * @param {readonly RestrictedImportPattern[]} patterns
 * @param {readonly string[]} [ignores]
 * @returns {Config}
 */
function fence(files, patterns, ignores = ["**/*.spec.ts"]) {
  return {
    files: [...files],
    ignores: [...ignores],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", { patterns }],
    },
  };
}

/**
 * Returns a fence blocking framework packages and sibling entries outside `allowed`.
 *
 * @param {readonly string[]} files
 * @param {readonly string[]} allowed
 * @param {string} message
 * @param {readonly string[]} [packages]
 * @param {readonly RestrictedImportPattern[]} [extra]
 * @returns {Config}
 */
function onlyEntries(
  files,
  allowed,
  message,
  packages = NO_FRAMEWORKS,
  extra = [],
) {
  return fence(files, [
    { group: [...packages], message },
    { regex: outside(allowed), message },
    ...extra,
  ]);
}

const PHASER_MSG =
  "The host, the scene helpers and the sound player know no framework, and nothing of the canvas or testing built on them.";
const FUZZBALL_MSG =
  "The fuzzball's entry imports nothing but the shapes and @fz/style's fuzzball, so code with no Phaser can take it.";
const TYPE_ONLY_PHASER_MSG =
  "The canvas and testing entries import Phaser, and the entries that load it, by type, or with import() where needed.";

export default defineConfig(
  // The report `yarn test:coverage` writes.
  globalIgnores(["coverage/"]),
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
  // Pure entries: no Phaser, no framework, no page reads; safe for a game's view.
  onlyEntries(
    PURE_BASE.map((entry) => `src/${entry}/**/*.ts`),
    PURE_BASE,
    "The pure entries import nothing but each other, so code with no Phaser can take them.",
  ),
  onlyEntries(
    ["src/fuzzball/**/*.ts"],
    ["shapes"],
    FUZZBALL_MSG,
    ["phaser", "@angular/*", "rxjs", "rxjs/*"],
    [{ regex: "^@fz/(?!style/fuzzball$)", message: FUZZBALL_MSG }],
  ),
  onlyEntries(
    ["src/bricks/**/*.ts"],
    ["color", "fuzzball", "shapes"],
    "The bricks' entry imports nothing but the shapes, the colors and the fuzzball, so code with no Phaser can take it.",
  ),
  // Browser-touching entries without Phaser or Angular: `measure` reads the
  // page and `paint` draws onto 2D canvases, so views cannot import either.
  onlyEntries(
    ["src/measure/**/*.ts"],
    ["insets", "layout"],
    "The measure entry knows no Phaser and no framework, and of the library only insets and layout.",
  ),
  onlyEntries(
    ["src/paint/**/*.ts"],
    PURE_BASE,
    "The paint entry knows no Phaser and no framework, and of the library only the insets, the colors, the layout and the shapes.",
  ),
  // Node-only spec helpers: import only the pure entries, never `..` (`testing`) or Vitest.
  onlyEntries(
    ["src/testing/pure/**/*.ts"],
    PURE_ALL.map((entry) => `../${entry}`),
    "The specs' pure helpers import nothing but the pure entries, so a spec in Node can take them.",
    [...NO_FRAMEWORKS, "vitest"],
  ),
  // A host, a scene and its sounds run in any app, Angular or not; depth-2
  // subfolder files under host, scene or sound follow the same allowlist.
  ...[
    {
      files: ["src/host/**/*.ts", "src/scene/**/*.ts", "src/sound/**/*.ts"],
      levels: 1,
    },
    {
      files: ["src/host/*/*.ts", "src/scene/*/*.ts", "src/sound/*/*.ts"],
      levels: 2,
    },
  ].map(({ files, levels }) =>
    fence(files, [
      { group: ["@angular/*", "rxjs", "rxjs/*"], message: PHASER_MSG },
      { regex: "^@fz/(?!core(?:/|$))", message: PHASER_MSG },
      { regex: outside(PHASER_ALLOWED, levels), message: PHASER_MSG },
    ]),
  ),
  // Canvas and testing keep Phaser and its loader entries type-only, loading
  // Phaser with `import()` only when needed; depth-2 subfolders permit 1-up
  // intra-entry imports while still gating `../../{host,scene,sound}`.
  ...[
    {
      files: ["src/canvas/**/*.ts", "src/testing/**/*.ts"],
      regex: "^(?:phaser(?:/|$)|(?:\\.\\./)+(?:host|scene|sound)(?:/|$))",
    },
    {
      files: ["src/canvas/*/*.ts", "src/testing/*/*.ts"],
      regex:
        "^(?:phaser(?:/|$)|\\.\\./(?:\\.\\./)+(?:host|scene|sound)(?:/|$))",
    },
  ].map(({ files, regex }) =>
    fence(
      files,
      [{ regex, allowTypeImports: true, message: TYPE_ONLY_PHASER_MSG }],
      ["**/*.spec.ts", "src/testing/pure/**"],
    ),
  ),
  // The testing entry itself may re-export and compose `@fz/ui/testing` helpers.
  {
    files: ["src/testing/**/*.ts"],
    ignores: ["**/*.spec.ts", "src/testing/pure/**"],
    rules: { "no-restricted-imports": "off" },
  },
);
