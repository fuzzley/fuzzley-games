import { statSync } from "node:fs";
import { join, posix } from "node:path";
import { type Config, defineConfig } from "eslint/config";
import { PHASER_GLOBAL } from "./base.ts";
import { inexactMathSyntax } from "./exact_math.ts";

/**
 * Names the imports a fence refuses, and why, as one of
 * `no-restricted-imports`' patterns: by a `group` of paths or by a `regex`.
 */
export type RestrictedImportPattern = (
  | {
      /** Paths as git's ignore rules write them, a `!` taking one back. */
      readonly group: readonly string[];
    }
  | {
      /** A regular expression the path matches. */
      readonly regex: string;
    }
) & {
  /** The names refused of what the pattern matches, where not all are. */
  readonly importNames?: readonly string[];
  /** Whether an import of types alone gets through. */
  readonly allowTypeImports?: boolean;
  readonly message: string;
};

/**
 * Names files outside a game's rules that lint holds to the rules' fence and
 * keeps to what they are handed, as it does the rules, and lets import
 * nothing beside them but one another.
 */
export interface HeldAsRules {
  /** The workspace's folder: `import.meta.dirname` in its `eslint.config.js`. */
  readonly root: string;
  /**
   * The files, by their paths from the workspace's folder, all in one
   * folder, such as the specs' helpers a script runs in Node.
   */
  readonly files: readonly string[];
}

/** Says which files under `src/testing/` {@link pureTestingHelpers} passes over. */
export interface PureTestingHelpers {
  /**
   * Files passed over beside `**\/*.spec.ts`, such as a workspace's
   * `heldAsRules` files when this preset sits after {@link phaserGameLayers}.
   */
  readonly ignores?: readonly string[];
}

/**
 * Says which libraries' entries a game drawn with Phaser lets its view
 * import beyond what every such game's does, which libraries are laid out in
 * its layers, which files outside its rules it holds as the rules are, and
 * whether those keep to exact arithmetic.
 */
export interface PhaserGameLayers {
  /**
   * The libraries' entries the view may import, such as
   * `@fz/style/fuzzball`, beside `@fz/core`, `@fz/phaser`'s pure entries and
   * the types of `@fz/style/themes`. Each is one entry, `@fz/<lib>/<entry>`,
   * never a library's package or a path below an entry, which the view's
   * fence can't let in, nor `@fz/style/themes`, whose values are the shell's.
   */
  readonly viewAllows?: readonly string[];
  /**
   * The libraries laid out in a game's layers, such as `@fz/brick-wall`,
   * whose entries are `<library>/<layer>/<entry>`, in the layers a game has.
   *
   * Each layer of the game takes a library's entries of its own layer and
   * of those below it, as the game's own fences allow, the shell the
   * scene's by type; what is held as the rules are takes its testing
   * entries too, which every library's testing fence keeps from the layers
   * themselves. Lint reads only the import, so a testing entry a held file
   * takes must be held as the rules are in its library, as its solver is.
   * Each is a library's package, never `@fz/core`.
   */
  readonly layered?: readonly string[];
  readonly heldAsRules?: HeldAsRules;
  /**
   * Whether the rules, and the files held as they are, keep to arithmetic
   * every engine rounds alike: `+`, `-`, `*`, `/` and the functions of `Math`
   * whose every digit the standard fixes, each called by its name.
   *
   * The view, whose art turns with `cos` and `sin`, never does.
   */
  readonly exact?: boolean;
}

// The folders of a game's rules and its view.
const RULES = ["src/rules/**/*.ts"];
const VIEW = ["src/view/**/*.ts"];

// What a layer's blocks pass over: its specs, and the helpers in a testing
// folder of its own, which only specs import.
const LAYER_IGNORES = ["**/*.spec.ts", "**/testing/**"];

// What the blocks of the files held as the rules are pass over: their specs
// alone, so a file held is held wherever it lies, src/testing/ among them.
const HELD_IGNORES = ["**/*.spec.ts"];

// Phaser itself, anchored, so @fz/phaser's entries aren't taken for it.
const PHASER = ["/phaser", "/phaser/*"];

// The frameworks the rules and the view are free of.
const FRAMEWORKS = ["@angular/*", "rxjs", "rxjs/*"];

// The libraries of the shell, which only it uses.
const SHELL_LIBRARIES = [
  "@fz/ui",
  "@fz/ui/*",
  "@fz/game-ui",
  "@fz/game-ui/*",
  "@fz/style",
  "@fz/style/*",
];

// @fz/phaser's entries that know no Phaser and no framework, the folders
// lib/phaser/eslint.config.js fences as its pure entries, and the fuzzball and
// the bricks drawn in their shapes, so the two lists change together.
const PURE_PHASER_ENTRIES = [
  "@fz/phaser/bricks",
  "@fz/phaser/color",
  "@fz/phaser/fuzzball",
  "@fz/phaser/insets",
  "@fz/phaser/layout",
  "@fz/phaser/shapes",
];

// Why the rules and the view read only what they are handed: a game taken up,
// a run played again from its seed, as an autopilot plays one, and a level, a
// wave or a puzzle made again from it all rely on a game playing the same from
// the same seed, moves and frames.
const CLOCK =
  "The rules and the view keep time by what the scene or the shell hands them, never by the clock or a timer, so a game plays the same again from the same moves and frames.";
const RANDOM =
  "The rules and the view draw their numbers from a seed they are handed, with @fz/core/random's createRandom() or drawAt(), so a game plays the same again from its seed.";
const MIXED_SEED =
  "The rules and the view mix a seed with a number through @fz/core/random's mixSeed(), in a stream named for what it is mixed for, never by hand, so no two streams draw from the same seeds and each stream's are pinned in its spec.";
const PAGE =
  "The rules and the view read nothing of the page, which the scene or the shell reads and hands them, so a game plays the same in Node as on the page.";
const STORAGE =
  "The rules and the view read nothing stored or fetched: the shell reads what is kept and hands them the record, so a game plays the same from the record it is handed, in Node as on the page.";

// The globals that read the clock, a number drawn from no seed, the page or
// what is stored or fetched, each group with its reason. The page's global
// object is among them under each of its names, so none of the others is
// reached through it.
const NONDETERMINISTIC_GLOBALS = [
  {
    names: [
      "performance",
      "setTimeout",
      "setInterval",
      "requestAnimationFrame",
      "requestIdleCallback",
    ],
    message: CLOCK,
  },
  { names: ["crypto"], message: RANDOM },
  {
    names: [
      "window",
      "self",
      "globalThis",
      "top",
      "parent",
      "frames",
      "opener",
      "document",
      "navigator",
      "location",
      "history",
      "screen",
      "visualViewport",
      "matchMedia",
      "devicePixelRatio",
      "innerWidth",
      "innerHeight",
      "getComputedStyle",
      "addEventListener",
      "ResizeObserver",
    ],
    message: PAGE,
  },
  {
    names: [
      "localStorage",
      "sessionStorage",
      "indexedDB",
      "caches",
      "cookieStore",
      "fetch",
    ],
    message: STORAGE,
  },
];

// The properties that draw a number from no seed, mix a seed by hand or read
// the clock, each with its reason.
const NONDETERMINISTIC_PROPERTIES = [
  { object: "Math", property: "random", message: RANDOM },
  { object: "Math", property: "imul", message: MIXED_SEED },
  { object: "Date", property: "now", message: CLOCK },
];

// Exact arithmetic's refusals for deterministic() blocks: skip Math members
// NONDETERMINISTIC_PROPERTIES already refuses with a reason of their own.
const INEXACT_SYNTAX = inexactMathSyntax(
  NONDETERMINISTIC_PROPERTIES.filter(({ object }) => object === "Math").map(
    ({ property }) => property,
  ),
);

// @fz/core/random's randomSeed(), which draws from Math.random() unless handed
// another source. The rules' and the view's fences hold it, since a
// no-restricted-imports of deterministic()'s own would replace theirs.
const RANDOM_SEED: RestrictedImportPattern = {
  group: ["@fz/core/random"],
  importNames: ["randomSeed"],
  message: RANDOM,
};

/**
 * Names a layer of a game drawn with Phaser, a folder under its `src/`, or of
 * a library laid out in them (`layered`), a folder of its entries.
 */
type Layer = "rules" | "view" | "scene" | "app" | "testing";

/**
 * Returns the pattern that refuses a library laid out in a game's layers
 * every path but the entries of the layers a layer of the game takes, each
 * `<library>/<layer>/<entry>` exactly, and those of the layers a group of
 * its fence refuses already, which it passes over so an import is refused
 * once; and the library's package too, unless the fence refuses it already.
 */
function layeredPattern(
  library: string,
  {
    takes,
    refused,
    withPackage,
  }: {
    readonly takes: readonly Layer[];
    readonly refused: readonly Layer[];
    readonly withPackage: boolean;
  },
  message: string,
): RestrictedImportPattern {
  const skipped = [
    `(?:${takes.join("|")})/[^/]+$`,
    ...(refused.length > 0 ? [`(?:${refused.join("|")})(?:/|$)`] : []),
  ];
  const below = `/(?!${skipped.join("|")})`;
  return {
    regex: `^${escapeRegExp(library)}${withPackage ? `(?:$|${below})` : below}`,
    message,
  };
}

/**
 * Returns the rules' fence, which what is held as the rules are holds to
 * too, taking of each library laid out in a game's layers its rules'
 * entries, and letting its testing entries by for the files held as the
 * rules are, such as a script's API, which `typescript()`'s fence on every
 * library's testing entries keeps from the rules themselves.
 */
function rulesFence(layered: readonly string[]): RestrictedImportPattern[] {
  const names = layered.map(escapeRegExp).join("|");
  return [
    {
      // @fz/* names a library's package, and refuses its entries as a
      // folder's files, so @fz/core taken back lets its entries in, as a
      // library laid out in the layers does, whose own pattern below names
      // the entries it takes; the view's fence names the entries
      // (@fz/*/*), so it takes them back by name.
      group: [
        ...PHASER,
        ...FRAMEWORKS,
        "@fz/*",
        "!@fz/core",
        ...layered.map((library) => `!${library}`),
      ],
      message: `The rules use no framework and no library but @fz/core${layered.map((library) => ` and ${library}'s rules`).join("")}.`,
    },
    {
      group: ["**/view", "**/view/**", "**/scene", "**/scene/**"],
      message: "The rules know nothing of how the game is drawn.",
    },
    {
      group: ["**/app", "**/app/**"],
      message: "The rules know nothing of the shell.",
    },
    layered.length === 0
      ? {
          group: ["**/testing", "**/testing/**"],
          message: "The rules know nothing of the specs' helpers.",
        }
      : {
          // Git's ignore rules can't take back a file whose folder is
          // excluded, so a regex names the testing entries let by.
          regex: `^(?!(?:${names})/testing/[^/]+$)(?:.*/)?testing(?:/.*)?$`,
          message: "The rules know nothing of the specs' helpers.",
        },
    ...layered.map((library) =>
      layeredPattern(
        library,
        {
          takes: ["rules"],
          refused: ["view", "scene", "app", "testing"],
          withPackage: true,
        },
        `The rules take of ${library} only its rules, each by its entry, as ${library}/rules/<entry>.`,
      ),
    ),
    RANDOM_SEED,
  ];
}

// A library's entry, the one kind of path the view's fence can let back in.
const LIBRARY_ENTRY = /^@fz\/[\w-]+\/[\w-]+$/;

// A library's package, the one kind of path `layered` takes.
const LIBRARY_PACKAGE = /^@fz\/[\w-]+$/;

// @fz/style's themes, which the view takes by type alone, such as the mode
// that picks a palette's inks, while the palettes themselves and the key a
// choice is kept under are the shell's.
const THEMES_ENTRY = "@fz/style/themes";

/**
 * Returns the view's fence, which lets in, of the libraries, `@fz/core`,
 * `@fz/phaser`'s pure entries, the entries given, the view's and the rules'
 * of each library laid out in the layers, and the types of
 * `@fz/style/themes`.
 */
function viewFence(
  allows: readonly string[],
  layered: readonly string[],
): RestrictedImportPattern[] {
  const entries = [...PURE_PHASER_ENTRIES, ...allows];
  const libraries = `@fz/core, ${[
    ...entries,
    ...layered.map((library) => `${library}'s view and rules`),
  ].join(", ")} and the types of ${THEMES_ENTRY}`;
  return [
    {
      group: [
        ...PHASER,
        ...FRAMEWORKS,
        // Every library's entries, never a package, where one is let back
        // in: git's ignore rules can't take back a file whose folder is
        // excluded.
        "@fz/*/*",
        "!@fz/core/*",
        ...entries.map((entry) => `!${entry}`),
        `!${THEMES_ENTRY}`,
        // A library laid out in the layers, whose own pattern below names
        // the entries the view takes.
        ...layered.map((library) => `!${library}/*`),
      ],
      message: `The view is plain TypeScript: no Phaser, no framework, and of the libraries only ${libraries}.`,
    },
    {
      // A library's package itself, but @fz/core, which a pattern of its own
      // names without excluding the entries let in.
      regex: "^@fz/(?!core$)[^/]+$",
      message: `The view takes of the libraries only ${libraries}.`,
    },
    {
      // A type import this matches skips every pattern of the fence, so it
      // names the one entry.
      group: [THEMES_ENTRY],
      allowTypeImports: true,
      message: `The view takes ${THEMES_ENTRY} by type alone, such as ColorMode: the shell reads the palette on the page and hands the view its roles and mode.`,
    },
    {
      group: ["**/scene", "**/scene/**", "**/app", "**/app/**"],
      message: "The view knows nothing of the scene or the shell.",
    },
    ...layered.map((library) =>
      layeredPattern(
        library,
        {
          takes: ["view", "rules"],
          refused: ["scene", "app", "testing"],
          withPackage: false,
        },
        `The view takes of ${library} only its view and its rules, each by its entry, as ${library}/view/<entry>.`,
      ),
    ),
    RANDOM_SEED,
  ];
}

/** Returns the scene's fence, which takes of each library laid out in the layers its scene's, its view's and its rules' entries. */
function sceneFence(layered: readonly string[]): RestrictedImportPattern[] {
  return [
    {
      group: [...FRAMEWORKS, ...SHELL_LIBRARIES, "@fz/phaser/canvas"],
      message: "The scene draws with Phaser alone, and knows no framework.",
    },
    {
      group: ["**/app", "**/app/**"],
      message: "The scene knows nothing of the shell.",
    },
    ...layered.map((library) =>
      layeredPattern(
        library,
        {
          takes: ["scene", "view", "rules"],
          refused: ["app", "testing"],
          withPackage: true,
        },
        `The scene takes of ${library} only its scene, its view and its rules, each by its entry, as ${library}/scene/<entry>.`,
      ),
    ),
  ];
}

/**
 * Returns the shell's fence, which takes of each library laid out in the
 * layers its shell's, its view's and its rules' entries, and its scene's by
 * type.
 */
function appFence(layered: readonly string[]): RestrictedImportPattern[] {
  return [
    {
      group: PHASER,
      message:
        "The shell never imports Phaser: the board loads the scene with import().",
    },
    {
      // A type import this matches skips every pattern of the fence, so a
      // library's scene below an entry gets through by type too.
      group: [
        "**/scene",
        "**/scene/**",
        "@fz/phaser/host",
        "@fz/phaser/scene",
        "@fz/phaser/sound",
      ],
      allowTypeImports: true,
      message:
        "The shell takes the scene and the host by type, and the board loads the scene with import(), so Phaser stays out of the first download.",
    },
    ...layered.map((library) =>
      layeredPattern(
        library,
        {
          takes: ["app", "view", "rules"],
          refused: ["scene", "testing"],
          withPackage: true,
        },
        `The shell takes of ${library} only its shell, its view and its rules, each by its entry, as ${library}/app/<entry>, and its scene by type.`,
      ),
    ),
  ];
}

/** Returns the block that fences files, but those it passes over, off from what they may not import. */
function fence(
  files: readonly string[],
  patterns: readonly RestrictedImportPattern[],
  ignores: readonly string[],
): Config {
  return {
    files: [...files],
    ignores: [...ignores],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", { patterns }],
    },
  };
}

/**
 * Returns the block that keeps files, but those it passes over, from reading
 * the clock, a number drawn from no seed, a seed mixed by hand, the page or
 * what is stored or fetched, and, with `exact`, to arithmetic every engine
 * rounds alike.
 *
 * Exact arithmetic's refusals join this block's own, since a later block
 * setting the same rules would replace them.
 */
function deterministic(
  files: readonly string[],
  ignores: readonly string[],
  { exact = false }: { readonly exact?: boolean } = {},
): Config {
  return {
    files: [...files],
    ignores: [...ignores],
    rules: {
      "no-restricted-properties": ["error", ...NONDETERMINISTIC_PROPERTIES],
      // Phaser's again, since this list replaces typescript()'s.
      "no-restricted-globals": [
        "error",
        PHASER_GLOBAL,
        ...NONDETERMINISTIC_GLOBALS.flatMap(({ names, message }) =>
          names.map((name) => ({ name, message })),
        ),
      ],
      // A date made from a time it is given is the same every run; one made
      // from nothing, or by calling `Date()`, is now.
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: `new Date() reads the clock. ${CLOCK}`,
        },
        {
          selector: "CallExpression[callee.name='Date']",
          message: `Date() reads the clock. ${CLOCK}`,
        },
        ...(exact ? INEXACT_SYNTAX : []),
      ],
    },
  };
}

/**
 * Returns whether a path names one file from the workspace's folder, as a
 * block's `files` matches it alone: no glob, nothing outside the folder and
 * nothing to normalize.
 */
function isPlainPath(file: string): boolean {
  return (
    !/[*?[\]{}!\\]/.test(file) &&
    !posix.isAbsolute(file) &&
    !file.startsWith("../") &&
    posix.normalize(file) === file
  );
}

/**
 * Returns text with exactly the syntax characters of a regular expression
 * escaped: with `/`, the only identity escapes the `u` flag allows, which
 * `no-restricted-imports` compiles a pattern with.
 *
 * Escaping more, such as `-`, would make ESLint's `new RegExp(…, "iu")`
 * throw.
 */
function escapeRegExp(text: string): string {
  return text.replaceAll(/[\\^$.*+?()[\]{}|]/g, "\\$&");
}

/**
 * Returns the pattern that lets the files held as the rules are import
 * nothing beside them but one another, once it has checked they are files of
 * one folder, named by their paths from the workspace's folder, which it has.
 */
function heldTogether({ root, files }: HeldAsRules): RestrictedImportPattern {
  const notPlain = files.find((file) => !isPlainPath(file));
  if (notPlain !== undefined) {
    throw new Error(
      `phaserGameLayers()'s heldAsRules takes only files by their paths from the workspace's folder, as src/testing/autopilot.ts, never a glob, not "${notPlain}".`,
    );
  }
  const folders = [...new Set(files.map((file) => posix.dirname(file)))];
  if (folders.length > 1) {
    throw new Error(
      `phaserGameLayers()'s heldAsRules takes only files of one folder, which may import one another, not files of "${folders.join('" and "')}".`,
    );
  }
  const missing = files.find(
    (file) => !statSync(join(root, file), { throwIfNoEntry: false })?.isFile(),
  );
  if (missing !== undefined) {
    throw new Error(
      `phaserGameLayers()'s heldAsRules names "${missing}", which the workspace doesn't have, and ESLint would pass over without a word.`,
    );
  }
  const names = files.map((file) => escapeRegExp(posix.basename(file, ".ts")));
  return {
    regex: `^\\.(?:$|/(?!(?:${names.join("|")})$))`,
    message:
      "What is held as the rules are, such as a helper the scripts load, imports nothing beside it but what is held with it: add the file to heldAsRules in eslint.config.js, which holds it to the rules' fence.",
  };
}

/**
 * Returns the fence around a game's rules (`src/rules/`), but their specs and
 * the helpers in a `testing` folder among them: no framework, no library but
 * `@fz/core`, nothing of how the game is drawn, of its shell or of the specs'
 * helpers, and only what they are handed, so no clock or timer, no number
 * drawn from no seed, no seed mixed by hand, nothing of the page and nothing
 * stored or fetched.
 *
 * A game drawn with Phaser takes it within {@link phaserGameLayers}. ESLint
 * takes a rule's options from the last block that sets it for a file, so a
 * block of the game's own that restricts imports, properties, globals or
 * syntax in its rules replaces these rather than adding to them.
 */
export function gameRules(): Config[] {
  return defineConfig(rulesLayer([], false, []));
}

/**
 * Returns the rules' fence, and the blocks that keep them and the files held
 * as they are to what they are handed, and to exact arithmetic where asked:
 * {@link gameRules}, and the rules' part of {@link phaserGameLayers}.
 */
function rulesLayer(
  held: readonly string[],
  exact: boolean,
  layered: readonly string[],
): Config[] {
  return [
    fence(RULES, rulesFence(layered), LAYER_IGNORES),
    deterministic(RULES, LAYER_IGNORES, { exact }),
    ...(held.length > 0 ? [deterministic(held, HELD_IGNORES, { exact })] : []),
  ];
}

/**
 * Returns the fence for top-level `src/testing/**\/*.ts` helpers (passing over
 * specs and any `ignores`) so they take `@angular/*` by type alone.
 *
 * Workspaces whose `src/testing/` runs in `angularTests({ projects })`'s
 * `pure` project (compiled with Vite's oxc rather than Analog's plugin) place
 * this before {@link phaserGameLayers}: `phaserGameLayers()` never matches
 * non-held `src/testing/**\/*.ts` files and overrides
 * `@typescript-eslint/no-restricted-imports` on `heldAsRules` files.
 */
export function pureTestingHelpers({
  ignores = [],
}: PureTestingHelpers = {}): Config[] {
  return defineConfig(
    fence(
      ["src/testing/**/*.ts"],
      [
        {
          group: ["@angular/*"],
          allowTypeImports: true,
          message:
            "The specs' helpers take Angular by type alone, since every project compiles them with oxc rather than Analog's plugin.",
        },
      ],
      ["**/*.spec.ts", ...ignores],
    ),
  );
}

/**
 * Returns the fences between the layers of a game drawn with Phaser, each a
 * folder under `src/` importing only the layers below it: the rules
 * (`src/rules/`), then the view (`src/view/`), then the scene
 * (`src/scene/`), then the shell (`src/app/`), whose board loads the scene
 * with `import()`. Each passes over its specs, and the helpers in a `testing`
 * folder within it, which `typescript()` keeps for the tests alone. The
 * rules and the view are kept to what they are handed besides: no clock or
 * timer, no number drawn from no seed, no seed mixed by hand, nothing of the
 * page and nothing stored or fetched.
 * With `exact`, the rules and what is held as they are keep to arithmetic
 * every engine rounds alike too.
 *
 * ESLint takes a rule's options from the last block that sets it for a file,
 * so a block of the game's own that restricts imports, properties, globals or
 * syntax in these folders replaces these rather than adding to them; what the
 * game lets in, or holds as the rules are, goes in the options instead.
 *
 * It throws for a path in `viewAllows` that is no library's entry, such as a
 * library's package or a path below an entry, or is `@fz/style/themes`, whose
 * types the view takes already, which the view's fence would name and yet
 * still refuse; in `layered`, for a path that is no library's package, or is
 * `@fz/core`, whose entries every layer takes already; and in
 * `heldAsRules`, for a glob or files of two folders, which the sibling
 * pattern can't be built from, or a file the workspace doesn't have, which
 * ESLint would pass over without a word.
 */
export function phaserGameLayers({
  viewAllows = [],
  layered = [],
  heldAsRules,
  exact = false,
}: PhaserGameLayers = {}): Config[] {
  const notEntry = viewAllows.find((allowed) => !LIBRARY_ENTRY.test(allowed));
  if (notEntry !== undefined) {
    throw new Error(
      `phaserGameLayers()'s viewAllows takes only a library's entries, as @fz/<lib>/<entry>, which the view's fence can let in, not "${notEntry}".`,
    );
  }
  if (viewAllows.includes(THEMES_ENTRY)) {
    throw new Error(
      `phaserGameLayers()'s viewAllows can't let in ${THEMES_ENTRY}, whose values are the shell's: the view takes its types already.`,
    );
  }
  const notPackage = layered.find((library) => !LIBRARY_PACKAGE.test(library));
  if (notPackage !== undefined) {
    throw new Error(
      `phaserGameLayers()'s layered takes only a library's package, as @fz/<lib>, whose entries are @fz/<lib>/<layer>/<entry>, not "${notPackage}".`,
    );
  }
  if (layered.includes("@fz/core")) {
    throw new Error(
      "phaserGameLayers()'s layered can't lay out @fz/core, whose entries every layer takes already.",
    );
  }
  const held = heldAsRules?.files ?? [];
  return defineConfig(
    fence(VIEW, viewFence(viewAllows, layered), LAYER_IGNORES),
    fence(["src/scene/**/*.ts"], sceneFence(layered), LAYER_IGNORES),
    fence(["src/app/**/*.ts"], appFence(layered), LAYER_IGNORES),
    heldAsRules && held.length > 0
      ? fence(
          held,
          [...rulesFence(layered), heldTogether(heldAsRules)],
          HELD_IGNORES,
        )
      : [],
    deterministic(VIEW, LAYER_IGNORES),
    // After the view's, so a file held as the rules are keeps to exact
    // arithmetic wherever it lies.
    rulesLayer(held, exact, layered),
  );
}
