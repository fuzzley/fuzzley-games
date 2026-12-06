import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { ESLint } from "eslint";
import type { Config } from "eslint/config";
import {
  type PhaserGameLayers,
  angular,
  gameRules,
  phaser,
  phaserGameLayers,
  scripts,
  templates,
  tests,
  typescript,
} from "./eslint.ts";

/** A tsconfig.json that takes in everything under src/. */
const TSCONFIG = JSON.stringify({
  compilerOptions: {
    strict: true,
    noEmit: true,
    module: "preserve",
    moduleResolution: "bundler",
    target: "ES2022",
  },
  include: ["src"],
});

/**
 * A block that keeps typescript-eslint from taking each lint for a single run.
 *
 * Where `CI` is `true`, as CI sets it, it takes each lint for one run of the
 * command line and keeps the program it builds for each tsconfig.json for the
 * rest of the process, so this file's lints, a workspace of their own each,
 * would fill the worker's heap.
 */
const LONG_RUN: Config = {
  languageOptions: {
    parserOptions: { disallowAutomaticSingleRunInference: true },
  },
};

/** The blocks a workspace whose code is all under src/ would use. */
function workspace(root: string): Config[] {
  return [
    ...typescript({ root, files: ["src/**/*.ts"] }),
    ...angular({ files: ["src/**/*.ts"], prefix: "fz" }),
    ...templates({ files: ["src/**/*.html"] }),
    ...tests({ files: ["src/**/*.spec.ts"] }),
    ...phaser({ files: ["src/scene/**/*.ts"] }),
    ...scripts({ files: ["tools/**/*.mjs"] }),
  ];
}

/** Phaser's global namespace, as its types declare it, whichever build runs. */
const PHASER_TYPES =
  "declare namespace Phaser {\n  const VERSION: string;\n}\n" +
  'declare module "phaser" {\n  export = Phaser;\n}\n';

/** A module that reads Phaser's version from the global, importing nothing. */
const READS_GLOBAL_PHASER = "export const version = Phaser.VERSION;\n";

/** The rule each layer's fence is, which adds to the testing fence's. */
const FENCE = "@typescript-eslint/no-restricted-imports";

/** A guard on a value its type says is always there, as Phaser's are. */
const GUARDED =
  "declare const scene: { cameras: { main: object } };\n" +
  "export const shaken = scene.cameras?.main !== undefined;\n";

/**
 * Returns a module whose function switches over a side, left or right,
 * with the cases given, then the line after the switch, if any.
 */
function sideSwitch(cases: readonly string[], after?: string): string {
  return [
    'export function sign(side: "left" | "right"): number {',
    "  switch (side) {",
    ...cases.map((line) => `    ${line}`),
    "  }",
    ...(after ? [`  ${after}`] : []),
    "}",
    "",
  ].join("\n");
}

/**
 * Returns a template that switches over a side, with a case for the left,
 * then the blocks given.
 */
function leftSwitch(...blocks: string[]): string {
  return [
    "@switch (side) {",
    '  @case ("left") {',
    "    <p>Left</p>",
    "  }",
    ...blocks.map((block) => `  ${block}`),
    "}",
    "",
  ].join("\n");
}

/**
 * Writes files into a workspace of their own, lints them with
 * {@link workspace}'s blocks and the blocks given, or made from the
 * workspace's folder, and returns the rules each one breaks.
 */
async function lint(
  files: Readonly<Record<string, string>>,
  blocks: readonly Config[] | ((root: string) => readonly Config[]) = [],
): Promise<Record<string, string[]>> {
  const root = await mkdtemp(join(tmpdir(), "fz-dev-eslint-"));
  try {
    await writeFile(join(root, "tsconfig.json"), TSCONFIG);
    for (const [name, text] of Object.entries(files)) {
      await mkdir(dirname(join(root, name)), { recursive: true });
      await writeFile(join(root, name), text);
    }
    const given = typeof blocks === "function" ? blocks(root) : blocks;
    const eslint = new ESLint({
      cwd: root,
      overrideConfigFile: true,
      overrideConfig: [...workspace(root), ...given, LONG_RUN],
    });
    const results = await eslint.lintFiles(Object.keys(files));
    return Object.fromEntries(
      results.map((result) => [
        result.filePath.slice(root.length + 1).replaceAll("\\", "/"),
        result.messages.map((message) => message.ruleId ?? message.message),
      ]),
    );
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 10 });
  }
}

/**
 * How long the file's first lint may take: it loads TypeScript's libraries
 * and typescript-eslint's rules, which every lint after it reuses. On CI's
 * runner it has taken 4.7 s of a test's 5 s, where each lint after it takes
 * a tenth of a second.
 */
const FIRST_LINT_TIMEOUT_MS = 30_000;

// Run before the tests, so that what every lint shares is loaded under a
// limit of its own, not in whichever test comes first.
beforeAll(async () => {
  await lint({ "src/app.ts": "export const loaded = true;\n" });
}, FIRST_LINT_TIMEOUT_MS);

describe("typescript", () => {
  it("keeps a library's testing helpers out of what isn't a test", async () => {
    const problems = await lint({ "src/app.ts": 'import "@fz/ui/testing";\n' });

    expect(problems["src/app.ts"]).toContain("no-restricted-imports");
  });

  it.each(["./testing", "./testing/fields", "../rules/levels/testing/fields"])(
    "keeps a testing folder's helpers, at %s, out of what isn't a test",
    async (imported) => {
      const problems = await lint({
        "src/app/board.ts": `import "${imported}";\n`,
      });

      expect(problems["src/app/board.ts"]).toEqual(["no-restricted-imports"]);
    },
  );

  it("lets code import a folder whose name only starts with testing", async () => {
    const problems = await lint({
      "src/app/board.ts": 'import "./testing_grounds/fields";\n',
    });

    expect(problems["src/app/board.ts"]).toEqual([]);
  });

  it("keeps code off the global Phaser, which only the specs' build of it sets", async () => {
    const problems = await lint({
      "src/phaser.d.ts": PHASER_TYPES,
      "src/scene.ts": READS_GLOBAL_PHASER,
    });

    expect(problems["src/scene.ts"]).toEqual(["no-restricted-globals"]);
  });

  it("keeps code off the global Phaser read through globalThis", async () => {
    const problems = await lint({
      "src/phaser.d.ts": PHASER_TYPES,
      "src/scene.ts": "export const version = globalThis.Phaser.VERSION;\n",
    });

    expect(problems["src/scene.ts"]).toEqual(["no-restricted-globals"]);
  });

  it("lets code read the Phaser it imports", async () => {
    const problems = await lint({
      "src/phaser.d.ts": PHASER_TYPES,
      "src/scene.ts":
        'import * as Phaser from "phaser";\n\n' + READS_GLOBAL_PHASER,
    });

    expect(problems["src/scene.ts"]).toEqual([]);
  });

  it("checks types, as in a template literal", async () => {
    const problems = await lint({
      "src/app.ts": "export const greeting = `Hi ${String(null)}${[1]}`;\n",
    });

    expect(problems["src/app.ts"]).toEqual([
      "@typescript-eslint/restrict-template-expressions",
    ]);
  });

  it("lets a template literal hold a number", async () => {
    const problems = await lint({
      "src/app.ts": "const lives = 3;\nexport const left = `${lives} left`;\n",
    });

    expect(problems["src/app.ts"]).toEqual([]);
  });

  it("holds a switch over a union to a case for every member", async () => {
    const problems = await lint({
      "src/app.ts": sideSwitch(['case "left":', "  return -1;"], "return 1;"),
    });

    expect(problems["src/app.ts"]).toEqual([
      "@typescript-eslint/switch-exhaustiveness-check",
    ]);
  });

  it("lets a switch's default stand for the members it doesn't name", async () => {
    const problems = await lint({
      "src/app.ts": sideSwitch([
        'case "left":',
        "  return -1;",
        "default:",
        "  return 1;",
      ]),
    });

    expect(problems["src/app.ts"]).toEqual([]);
  });
});

describe("tests", () => {
  it("lets a test use a library's testing helpers", async () => {
    const problems = await lint({
      "src/app.spec.ts": 'import "@fz/ui/testing";\n',
    });

    expect(problems["src/app.spec.ts"]).toEqual([]);
  });

  it("lets a test use a testing folder's helpers", async () => {
    const problems = await lint({
      "src/rules/run.spec.ts":
        'import "./testing/fields";\nimport "../testing/play";\n',
    });

    expect(problems["src/rules/run.spec.ts"]).toEqual([]);
  });

  it("lets a test assert what it knows is there", async () => {
    const problems = await lint({
      "src/app.spec.ts":
        "const found = [1].find((n) => n === 1);\nexport const one = found!;\n",
    });

    expect(problems["src/app.spec.ts"]).toEqual([]);
  });
});

describe("phaser", () => {
  it("lets code that drives Phaser guard what Phaser's types say is there", async () => {
    const problems = await lint({ "src/scene/board.ts": GUARDED });

    expect(problems["src/scene/board.ts"]).toEqual([]);
  });

  it("holds other code to the rule", async () => {
    const problems = await lint({ "src/rules/board.ts": GUARDED });

    expect(problems["src/rules/board.ts"]).toContain(
      "@typescript-eslint/no-unnecessary-condition",
    );
  });
});

describe("angular", () => {
  it("holds a component's selector to the prefix", async () => {
    const problems = await lint({
      "src/thing.ts": [
        'import { Component } from "@angular/core";',
        '@Component({ selector: "app-thing", template: "" })',
        "export class ThingComponent {}",
        "",
      ].join("\n"),
    });

    expect(problems["src/thing.ts"]).toContain(
      "@angular-eslint/component-selector",
    );
  });
});

describe("templates", () => {
  it("asks a button what kind it is", async () => {
    const problems = await lint({
      "src/thing.html": "<button>Go</button>\n",
    });

    expect(problems["src/thing.html"]).toEqual([
      "@angular-eslint/template/button-has-type",
    ]);
  });

  it("asks a button for what it says", async () => {
    const problems = await lint({
      "src/thing.html": '<button type="button"></button>\n',
    });

    expect(problems["src/thing.html"]).toEqual([
      "@angular-eslint/template/elements-content",
    ]);
  });

  it("takes @fz/game-ui's Pause and Sound as what their buttons say", async () => {
    const problems = await lint({
      "src/thing.html": [
        '<button type="button" fzBarPause outcome="playing"></button>',
        '<button type="button" fzBarSound [soundOn]="true"></button>',
        "",
      ].join("\n"),
    });

    expect(problems["src/thing.html"]).toEqual([]);
  });

  it("asks a switch what it shows for the values it doesn't name", async () => {
    const problems = await lint({ "src/thing.html": leftSwitch() });

    expect(problems["src/thing.html"]).toEqual([
      "@angular-eslint/template/require-switch-default",
    ]);
  });

  it("takes `@default never;` as a switch's default", async () => {
    const problems = await lint({
      "src/thing.html": leftSwitch("@default never;"),
    });

    expect(problems["src/thing.html"]).toEqual([]);
  });

  it("refuses an inline svg, where an icon is <fz-icon>", async () => {
    const problems = await lint({
      "src/thing.html":
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M0 0" /></svg>\n',
    });

    expect(problems["src/thing.html"]).toEqual(["fz-template/no-inline-svg"]);
  });

  it("takes an icon by its name", async () => {
    const problems = await lint({
      "src/thing.html": '<fz-icon name="close" />\n',
    });

    expect(problems["src/thing.html"]).toEqual([]);
  });

  it("lets a workspace draw a picture in the file it names", async () => {
    const problems = await lint(
      {
        "src/thing.html":
          '<svg viewBox="0 0 300 200" role="img" aria-label="A wall."></svg>\n',
      },
      [
        {
          files: ["src/thing.html"],
          rules: { "fz-template/no-inline-svg": "off" },
        },
      ],
    );

    expect(problems["src/thing.html"]).toEqual([]);
  });

  it("refuses a title that says what the aria-label says", async () => {
    const problems = await lint({
      "src/thing.html":
        '<button type="button" title="Close" aria-label=" close ">x</button>\n',
    });

    expect(problems["src/thing.html"]).toEqual([
      "fz-template/no-repeated-name",
    ]);
  });

  it("refuses a title bound to what the aria-label is bound to", async () => {
    const problems = await lint({
      "src/thing.html":
        '<button type="button" title="{{ name }}" [attr.aria-label]="name">x</button>\n',
    });

    expect(problems["src/thing.html"]).toEqual([
      "fz-template/no-repeated-name",
    ]);
  });

  it("refuses the two bound alike, however one is wrapped", async () => {
    const problems = await lint({
      "src/thing.html": [
        "<button",
        '  type="button"',
        "  [title]=\"open ? 'Close' : 'Open'\"",
        '  [attr.aria-label]="',
        "    open",
        "      ? 'Close'",
        "      : 'Open'",
        '  "',
        ">",
        "  x",
        "</button>",
        "",
      ].join("\n"),
    });

    expect(problems["src/thing.html"]).toEqual([
      "fz-template/no-repeated-name",
    ]);
  });

  it("takes a title beside an aria-label that says something else", async () => {
    const problems = await lint({
      "src/thing.html": [
        '<button type="button" title="Close the menu" aria-label="Close">x</button>',
        '<button type="button" title="name" [attr.aria-label]="name">x</button>',
        '<button type="button" [title]="name" [attr.aria-label]="label">x</button>',
        '<button type="button" title="Close">x</button>',
        "",
      ].join("\n"),
    });

    expect(problems["src/thing.html"]).toEqual([]);
  });
});

describe("scripts", () => {
  it("asks a function for the types of what it takes", async () => {
    const problems = await lint({
      "tools/run.mjs": "export function double(n) {\n  return n * 2;\n}\n",
    });

    expect(problems["tools/run.mjs"]).toContain("jsdoc/require-jsdoc");
  });

  it("takes a function whose JSDoc carries its types", async () => {
    const problems = await lint({
      "tools/run.mjs": [
        "/**",
        " * Returns a number twice over.",
        " *",
        " * @param {number} n",
        " * @returns {number}",
        " */",
        "export function double(n) {",
        "  return n * 2;",
        "}",
        "",
      ].join("\n"),
    });

    expect(problems["tools/run.mjs"]).toEqual([]);
  });
});

describe("gameRules", () => {
  it.each([
    "@angular/core",
    "rxjs",
    "phaser",
    "@fz/ui/dialog",
    "@fz/game-ui",
    "../app/play/game.service",
  ])("keeps the rules off %s", async (imported) => {
    const problems = await lint(
      { "src/rules/field.ts": `import "${imported}";\n` },
      gameRules(),
    );

    expect(problems["src/rules/field.ts"]).toEqual([FENCE]);
  });

  it("keeps the rules off the specs' helpers, as typescript() keeps all but the tests", async () => {
    const problems = await lint(
      { "src/rules/field.ts": 'import "../testing/field_picture";\n' },
      gameRules(),
    );

    expect(problems["src/rules/field.ts"]).toEqual([
      "no-restricted-imports",
      FENCE,
    ]);
  });

  it("lets the rules take @fz/core and one another", async () => {
    const problems = await lint(
      {
        "src/rules/field.ts":
          'import "@fz/core/random";\nimport "./difficulty";\n',
        "src/rules/difficulty.ts": "export const easy = 1;\n",
      },
      gameRules(),
    );

    expect(problems["src/rules/field.ts"]).toEqual([]);
  });

  it("passes over the helpers in a testing folder among the rules", async () => {
    const problems = await lint(
      {
        "src/rules/levels/testing/fields.ts":
          'import "@angular/core";\nexport const now = Date.now();\n',
      },
      gameRules(),
    );

    expect(problems["src/rules/levels/testing/fields.ts"]).toEqual([]);
  });

  it.each([
    ["Date.now()", "no-restricted-properties"],
    ["new Date()", "no-restricted-syntax"],
    ["Math.random()", "no-restricted-properties"],
    ["window.innerWidth", "no-restricted-globals"],
    ['localStorage.getItem("field")', "no-restricted-globals"],
  ])("keeps the rules off %s", async (read, rule) => {
    const problems = await lint(
      { "src/rules/field.ts": `export const read = ${read};\n` },
      gameRules(),
    );

    expect(problems["src/rules/field.ts"]).toEqual([rule]);
  });

  it("leaves the rules every function of Math", async () => {
    const problems = await lint(
      { "src/rules/field.ts": "export const read = Math.sin(Math.PI) ** 2;\n" },
      gameRules(),
    );

    expect(problems["src/rules/field.ts"]).toEqual([]);
  });

  it("leaves the rules' specs and the shell free of the fence", async () => {
    const code = 'import "@angular/core";\nexport const now = Date.now();\n';

    const problems = await lint(
      { "src/rules/field.spec.ts": code, "src/app/game.service.ts": code },
      gameRules(),
    );

    expect(problems).toEqual({
      "src/rules/field.spec.ts": [],
      "src/app/game.service.ts": [],
    });
  });
});

describe("phaserGameLayers", () => {
  it.each([
    ["src/rules/run.ts", "../view/paint"],
    ["src/rules/run.ts", "@fz/phaser/shapes"],
    ["src/view/paint.ts", "../scene/belt"],
    ["src/scene/belt.ts", "../app/board"],
    ["src/scene/belt.ts", "@angular/core"],
    ["src/scene/belt.ts", "@fz/phaser/canvas"],
    ["src/scene/belt.ts", "@fz/ui/dialog"],
    ["src/app/board.ts", "phaser"],
    ["src/app/board.ts", "@fz/phaser/host"],
  ])("keeps %s off %s", async (file, imported) => {
    const problems = await lint(
      { [file]: `import "${imported}";\n` },
      phaserGameLayers(),
    );

    expect(problems[file]).toEqual([FENCE]);
  });

  it("keeps the rules off the specs' helpers, as typescript() keeps all but the tests", async () => {
    const problems = await lint(
      { "src/rules/run.ts": 'import "../testing/fields";\n' },
      phaserGameLayers(),
    );

    expect(problems["src/rules/run.ts"]).toEqual([
      "no-restricted-imports",
      FENCE,
    ]);
  });

  it("lets the rules take @fz/core", async () => {
    const problems = await lint(
      { "src/rules/run.ts": 'import "@fz/core/math";\n' },
      phaserGameLayers(),
    );

    expect(problems["src/rules/run.ts"]).toEqual([]);
  });

  it("passes over the helpers in a testing folder within each layer", async () => {
    const helper =
      'import "phaser";\nimport "@angular/core";\nexport const now = Date.now();\n';

    const problems = await lint(
      {
        "src/rules/testing/runs.ts": helper,
        "src/view/hud/testing/paints.ts": helper,
        "src/scene/testing/belts.ts": helper,
        "src/app/testing/boards.ts": helper,
      },
      phaserGameLayers(),
    );

    expect(problems).toEqual({
      "src/rules/testing/runs.ts": [],
      "src/view/hud/testing/paints.ts": [],
      "src/scene/testing/belts.ts": [],
      "src/app/testing/boards.ts": [],
    });
  });

  it("fences a folder whose name only starts with testing as its layer", async () => {
    const problems = await lint(
      {
        "src/rules/testing_grounds/runs.ts":
          'import "phaser";\nexport const now = Date.now();\n',
      },
      phaserGameLayers(),
    );

    expect(problems["src/rules/testing_grounds/runs.ts"]).toEqual([
      FENCE,
      "no-restricted-properties",
    ]);
  });

  it("leaves a layer's specs free to import what the layer may not", async () => {
    const problems = await lint(
      { "src/rules/run.spec.ts": 'import "../view/paint";\n' },
      phaserGameLayers(),
    );

    expect(problems["src/rules/run.spec.ts"]).toEqual([]);
  });

  it("keeps Phaser and the frameworks out of the rules and the view", async () => {
    const problems = await lint(
      {
        "src/rules/run.ts": 'import "phaser";\n',
        "src/view/paint.ts": 'import "@angular/core";\n',
      },
      phaserGameLayers(),
    );

    expect(problems).toEqual({
      "src/rules/run.ts": [FENCE],
      "src/view/paint.ts": [FENCE],
    });
  });

  it("lets the view take @fz/core and @fz/phaser's pure entries, the fuzzball's and the bricks' among them", async () => {
    const problems = await lint(
      {
        "src/view/paint.ts":
          'import "@fz/core/math";\nimport "@fz/phaser/shapes";\nimport "@fz/phaser/fuzzball";\nimport "@fz/phaser/bricks";\n',
      },
      phaserGameLayers(),
    );

    expect(problems["src/view/paint.ts"]).toEqual([]);
  });

  it("keeps the view off every other library's entries and packages", async () => {
    const problems = await lint(
      {
        "src/view/paint.ts":
          'import "@fz/style/fuzzball";\nimport "@fz/phaser";\n',
      },
      phaserGameLayers(),
    );

    expect(problems["src/view/paint.ts"]).toEqual([FENCE, FENCE]);
  });

  it("lets the view take an entry the game allows, but not its package", async () => {
    const problems = await lint(
      {
        "src/view/paint.ts":
          'import "@fz/style/fuzzball";\nimport "@fz/style";\n',
      },
      phaserGameLayers({ viewAllows: ["@fz/style/fuzzball"] }),
    );

    expect(problems["src/view/paint.ts"]).toEqual([FENCE]);
  });

  it("lets the view take @fz/style/themes by type alone", async () => {
    const problems = await lint(
      {
        "src/view/palette.ts":
          'import type { ColorMode } from "@fz/style/themes";\nexport type Mode = ColorMode;\n',
        "src/view/keys.ts":
          'import { THEME_STORAGE_KEY } from "@fz/style/themes";\nexport { THEME_STORAGE_KEY };\n',
      },
      phaserGameLayers(),
    );

    expect(problems).toEqual({
      "src/view/palette.ts": [],
      "src/view/keys.ts": [FENCE],
    });
  });

  it("keeps the view off every other library's entries and packages, even by type", async () => {
    const problems = await lint(
      {
        "src/view/paint.ts":
          'import type { FUZZBALL } from "@fz/style/fuzzball";\nimport type { Style } from "@fz/style";\nexport type Shown = [typeof FUZZBALL, Style];\n',
      },
      phaserGameLayers(),
    );

    expect(problems["src/view/paint.ts"]).toEqual([FENCE, FENCE]);
  });

  it("keeps the rules off @fz/style/themes, even by type", async () => {
    const problems = await lint(
      {
        "src/rules/run.ts":
          'import type { ColorMode } from "@fz/style/themes";\nexport type Mode = ColorMode;\n',
      },
      phaserGameLayers(),
    );

    expect(problems["src/rules/run.ts"]).toEqual([FENCE]);
  });

  it("refuses the rules and the view @fz/core's unseeded randomSeed()", async () => {
    const code =
      'import { randomSeed } from "@fz/core/random";\nexport { randomSeed };\n';

    const problems = await lint(
      { "src/rules/run.ts": code, "src/view/paint.ts": code },
      phaserGameLayers(),
    );

    expect(problems).toEqual({
      "src/rules/run.ts": [FENCE],
      "src/view/paint.ts": [FENCE],
    });
  });

  it.each(["@fz/style", "@fz/style/fuzzball/colors"])(
    "refuses to let the view take %s, which is no library's entry",
    (allowed) => {
      expect(() => phaserGameLayers({ viewAllows: [allowed] })).toThrow(
        `viewAllows takes only a library's entries, as @fz/<lib>/<entry>, which the view's fence can let in, not "${allowed}"`,
      );
    },
  );

  it("refuses to let the view take @fz/style/themes, whose types it takes already", () => {
    expect(() =>
      phaserGameLayers({ viewAllows: ["@fz/style/themes"] }),
    ).toThrow(
      "viewAllows can't let in @fz/style/themes, whose values are the shell's",
    );
  });

  it("lets the shell take the scene by type alone", async () => {
    const problems = await lint(
      {
        "src/app/board.ts":
          'import type { Belt } from "../scene/belt";\nexport type Shown = Belt;\n',
        "src/app/shell.ts": 'import "../scene/belt";\n',
      },
      phaserGameLayers(),
    );

    expect(problems).toEqual({
      "src/app/board.ts": [],
      "src/app/shell.ts": [FENCE],
    });
  });

  // Exact arithmetic's refusals join these, so each must hold with it too.
  describe.each<[string, PhaserGameLayers]>([
    ["as every game has them", {}],
    ["held to exact arithmetic", { exact: true }],
  ])("with the rules %s", (_, options) => {
    it.each([
      ["Date.now()", "no-restricted-properties"],
      ["new Date()", "no-restricted-syntax"],
      ["Date()", "no-restricted-syntax"],
      ["performance.now()", "no-restricted-globals"],
      ["setTimeout(() => undefined, 1)", "no-restricted-globals"],
      ["Math.random()", "no-restricted-properties"],
      ["Math.imul(7, 9)", "no-restricted-properties"],
      ["window.innerWidth", "no-restricted-globals"],
      ["globalThis.innerWidth", "no-restricted-globals"],
      ['localStorage.getItem("run")', "no-restricted-globals"],
    ])("keeps the rules and the view off %s", async (read, rule) => {
      const code = `export const read = ${read};\n`;

      const problems = await lint(
        { "src/rules/run.ts": code, "src/view/paint.ts": code },
        phaserGameLayers(options),
      );

      expect(problems).toEqual({
        "src/rules/run.ts": [rule],
        "src/view/paint.ts": [rule],
      });
    });

    it("keeps the rules and the view off the global Phaser too, though their list of globals replaces the one every file has", async () => {
      const problems = await lint(
        {
          "src/phaser.d.ts": PHASER_TYPES,
          "src/rules/run.ts": READS_GLOBAL_PHASER,
          "src/view/paint.ts": READS_GLOBAL_PHASER,
        },
        phaserGameLayers(options),
      );

      expect(problems).toEqual({
        "src/phaser.d.ts": [],
        "src/rules/run.ts": ["no-restricted-globals"],
        "src/view/paint.ts": ["no-restricted-globals"],
      });
    });
  });

  it("lets the rules make a date from a time they are handed", async () => {
    const problems = await lint(
      {
        "src/rules/run.ts":
          "export const at = (time: number): Date => new Date(time);\n",
      },
      phaserGameLayers(),
    );

    expect(problems["src/rules/run.ts"]).toEqual([]);
  });

  it("leaves the specs, the scene and the shell the clock", async () => {
    const code = "export const now = Date.now();\n";

    const problems = await lint(
      {
        "src/rules/run.spec.ts": code,
        "src/scene/belt.ts": code,
        "src/app/board.ts": code,
      },
      phaserGameLayers(),
    );

    expect(problems).toEqual({
      "src/rules/run.spec.ts": [],
      "src/scene/belt.ts": [],
      "src/app/board.ts": [],
    });
  });

  it("holds the files a game names as the rules are", async () => {
    const problems = await lint(
      {
        "src/testing/autopilot.ts":
          'import "@angular/core";\nexport const now = Date.now();\n',
        "src/testing/fields.ts": 'import "@angular/core";\n',
      },
      (root) =>
        phaserGameLayers({
          heldAsRules: { root, files: ["src/testing/autopilot.ts"] },
        }),
    );

    expect(problems).toEqual({
      "src/testing/autopilot.ts": [FENCE, "no-restricted-properties"],
      "src/testing/fields.ts": [],
    });
  });

  it("lets a file held as the rules are import another held with it", async () => {
    const problems = await lint(
      {
        "src/testing/autopilot.ts":
          'import "./kept_run";\nimport "../rules/run";\n',
        "src/testing/kept_run.ts": "export const kept = 1;\n",
      },
      (root) =>
        phaserGameLayers({
          heldAsRules: {
            root,
            files: ["src/testing/autopilot.ts", "src/testing/kept_run.ts"],
          },
        }),
    );

    expect(problems["src/testing/autopilot.ts"]).toEqual([]);
  });

  it("refuses a file held as the rules are anything else beside it", async () => {
    const problems = await lint(
      {
        "src/testing/autopilot.ts":
          'import "./fields";\nimport "./kept_run/sub";\nimport "./sub/x";\nimport ".";\n',
        "src/testing/kept_run.ts": "export const kept = 1;\n",
      },
      (root) =>
        phaserGameLayers({
          heldAsRules: {
            root,
            files: ["src/testing/autopilot.ts", "src/testing/kept_run.ts"],
          },
        }),
    );

    expect(problems["src/testing/autopilot.ts"]).toEqual([
      FENCE,
      FENCE,
      FENCE,
      FENCE,
    ]);
  });

  it("reads a held file's name as it is written, not as a pattern", async () => {
    const problems = await lint(
      {
        "src/testing/autopilot.ts":
          'import "./kept.run";\nimport "./kept-run";\n',
        "src/testing/kept.run.ts": "export const kept = 1;\n",
      },
      (root) =>
        phaserGameLayers({
          heldAsRules: {
            root,
            files: ["src/testing/autopilot.ts", "src/testing/kept.run.ts"],
          },
        }),
    );

    expect(problems["src/testing/autopilot.ts"]).toEqual([FENCE]);
  });

  it.each([
    [
      "a glob",
      ["src/testing/*.ts"],
      'takes only files by their paths from the workspace\'s folder, as src/testing/autopilot.ts, never a glob, not "src/testing/*.ts"',
    ],
    [
      "a path from the root of the disk",
      ["/src/testing/autopilot.ts"],
      'takes only files by their paths from the workspace\'s folder, as src/testing/autopilot.ts, never a glob, not "/src/testing/autopilot.ts"',
    ],
    [
      "a path out of the workspace's folder",
      ["../src/testing/autopilot.ts"],
      'takes only files by their paths from the workspace\'s folder, as src/testing/autopilot.ts, never a glob, not "../src/testing/autopilot.ts"',
    ],
    [
      "a path written with backslashes",
      ["src\\testing\\autopilot.ts"],
      'takes only files by their paths from the workspace\'s folder, as src/testing/autopilot.ts, never a glob, not "src\\testing\\autopilot.ts"',
    ],
    [
      "a path that normalizes to another",
      ["./src/testing/autopilot.ts"],
      'takes only files by their paths from the workspace\'s folder, as src/testing/autopilot.ts, never a glob, not "./src/testing/autopilot.ts"',
    ],
    [
      "files of two folders",
      ["src/testing/autopilot.ts", "src/tools/report.ts"],
      'takes only files of one folder, which may import one another, not files of "src/testing" and "src/tools"',
    ],
    [
      "a file the workspace doesn't have",
      ["src/testing/autopilot.ts", "src/testing/gone.ts"],
      'names "src/testing/gone.ts", which the workspace doesn\'t have',
    ],
  ])("refuses to hold %s as the rules are", async (_, files, message) => {
    const held = lint(
      {
        "src/testing/autopilot.ts": "export const auto = 1;\n",
        "src/tools/report.ts": "export const report = 1;\n",
      },
      (root) => phaserGameLayers({ heldAsRules: { root, files } }),
    );

    await expect(held).rejects.toThrow(
      `phaserGameLayers()'s heldAsRules ${message}`,
    );
  });
});

describe("phaserGameLayers({ layered })", () => {
  /** A library laid out in a game's layers, as a game's config names it. */
  const LAYERED: PhaserGameLayers = { layered: ["@fz/brick-wall"] };

  /** The rule every library's testing entries are fenced by, which a layer's fence adds to. */
  const TESTING_FENCE = "no-restricted-imports";

  /** Returns a module that imports each path given for what it does. */
  function importing(...paths: string[]): string {
    return paths.map((path) => `import "${path}";\n`).join("");
  }

  it.each([
    ["src/rules/run.ts", ["@fz/brick-wall/rules/wall"]],
    [
      "src/view/paint.ts",
      ["@fz/brick-wall/view/paint", "@fz/brick-wall/rules/wall"],
    ],
    [
      "src/scene/belt.ts",
      [
        "@fz/brick-wall/scene/belt",
        "@fz/brick-wall/view/paint",
        "@fz/brick-wall/rules/wall",
      ],
    ],
    [
      "src/app/board.ts",
      [
        "@fz/brick-wall/app/board",
        "@fz/brick-wall/view/paint",
        "@fz/brick-wall/rules/wall",
      ],
    ],
  ])(
    "lets %s take the library's entries of its layer and below",
    async (file, paths) => {
      const problems = await lint(
        { [file]: importing(...paths) },
        phaserGameLayers(LAYERED),
      );

      expect(problems[file]).toEqual([]);
    },
  );

  it.each([
    ["src/rules/run.ts", "@fz/brick-wall/view/paint"],
    ["src/rules/run.ts", "@fz/brick-wall/scene/belt"],
    ["src/rules/run.ts", "@fz/brick-wall/app/board"],
    ["src/rules/run.ts", "@fz/brick-wall/rules/wall/sub"],
    ["src/rules/run.ts", "@fz/brick-wall/rules"],
    ["src/rules/run.ts", "@fz/brick-wall/other/thing"],
    ["src/rules/run.ts", "@fz/brick-wall"],
    ["src/view/paint.ts", "@fz/brick-wall/scene/belt"],
    ["src/view/paint.ts", "@fz/brick-wall/scene/belt/sub"],
    ["src/view/paint.ts", "@fz/brick-wall/app/board"],
    ["src/view/paint.ts", "@fz/brick-wall/view/paint/sub"],
    ["src/view/paint.ts", "@fz/brick-wall/view"],
    ["src/view/paint.ts", "@fz/brick-wall"],
    ["src/scene/belt.ts", "@fz/brick-wall/app/board"],
    ["src/scene/belt.ts", "@fz/brick-wall/scene/belt/sub"],
    ["src/scene/belt.ts", "@fz/brick-wall"],
    ["src/app/board.ts", "@fz/brick-wall/scene/belt"],
    ["src/app/board.ts", "@fz/brick-wall/scene/belt/sub"],
    ["src/app/board.ts", "@fz/brick-wall/app/board/sub"],
    ["src/app/board.ts", "@fz/brick-wall"],
  ])("keeps %s off %s, once", async (file, imported) => {
    const problems = await lint(
      { [file]: importing(imported) },
      phaserGameLayers(LAYERED),
    );

    expect(problems[file]).toEqual([FENCE]);
  });

  it("keeps the rules off the specs' helpers once in their fence, as typescript() keeps all but the tests", async () => {
    const problems = await lint(
      { "src/rules/run.ts": importing("../testing/fields") },
      phaserGameLayers(LAYERED),
    );

    expect(problems["src/rules/run.ts"]).toEqual([
      "no-restricted-imports",
      FENCE,
    ]);
  });

  it("lets the shell take the library's scene by type alone", async () => {
    const problems = await lint(
      {
        "src/app/board.ts":
          'import type { Belt } from "@fz/brick-wall/scene/belt";\nexport type Shown = Belt;\n',
      },
      phaserGameLayers(LAYERED),
    );

    expect(problems["src/app/board.ts"]).toEqual([]);
  });

  it.each([
    "src/rules/run.ts",
    "src/view/paint.ts",
    "src/scene/belt.ts",
    "src/app/board.ts",
  ])(
    "keeps %s off the library's testing entries by every library's testing fence, once",
    async (file) => {
      const problems = await lint(
        { [file]: importing("@fz/brick-wall/testing/solver") },
        phaserGameLayers(LAYERED),
      );

      expect(problems[file]).toEqual([TESTING_FENCE]);
    },
  );

  it("lets a file held as the rules are, such as a script's API, take the library's rules and testing entries", async () => {
    const problems = await lint(
      {
        "src/testing/certify_api.ts": importing(
          "@fz/brick-wall/testing/solver",
          "@fz/brick-wall/rules/wall",
        ),
      },
      (root) => [
        ...tests({ files: ["src/testing/**/*.ts"] }),
        ...phaserGameLayers({
          ...LAYERED,
          heldAsRules: { root, files: ["src/testing/certify_api.ts"] },
        }),
      ],
    );

    expect(problems["src/testing/certify_api.ts"]).toEqual([]);
  });

  it.each([
    "@fz/brick-wall/view/paint",
    "@fz/brick-wall/testing/solver/sub",
    "@fz/core/testing",
    "./fields",
  ])("keeps a file held as the rules are off %s, once", async (imported) => {
    const problems = await lint(
      {
        "src/testing/certify_api.ts": importing(imported),
        "src/testing/fields.ts": "export const field = 1;\n",
      },
      (root) => [
        ...tests({ files: ["src/testing/**/*.ts"] }),
        ...phaserGameLayers({
          ...LAYERED,
          heldAsRules: { root, files: ["src/testing/certify_api.ts"] },
        }),
      ],
    );

    expect(problems["src/testing/certify_api.ts"]).toEqual([FENCE]);
  });

  it("leaves the specs' other helpers the library's testing entries and every layer", async () => {
    const problems = await lint(
      {
        "src/testing/fields.ts": importing(
          "@fz/brick-wall/testing/fields",
          "@fz/brick-wall/scene/belt",
        ),
      },
      [
        ...tests({ files: ["src/testing/**/*.ts"] }),
        ...phaserGameLayers(LAYERED),
      ],
    );

    expect(problems["src/testing/fields.ts"]).toEqual([]);
  });

  it("takes each library laid out in the layers", async () => {
    const problems = await lint(
      {
        "src/rules/run.ts": importing(
          "@fz/brick-wall/rules/wall",
          "@fz/tile-wall/rules/tiles",
          "@fz/tile-wall/view/paint",
        ),
      },
      phaserGameLayers({ layered: ["@fz/brick-wall", "@fz/tile-wall"] }),
    );

    expect(problems["src/rules/run.ts"]).toEqual([FENCE]);
  });

  it("lets nothing of a library by that a game doesn't lay out in its layers", async () => {
    const problems = await lint(
      {
        "src/rules/run.ts": importing("@fz/brick-wall/rules/wall"),
        "src/view/paint.ts": importing("@fz/brick-wall/view/paint"),
      },
      phaserGameLayers(),
    );

    expect(problems).toEqual({
      "src/rules/run.ts": [FENCE],
      "src/view/paint.ts": [FENCE],
    });
  });

  it.each(["@fz/brick-wall/rules", "brick-wall", "@fz/*"])(
    "refuses to lay out %s, which is no library's package",
    (library) => {
      expect(() => phaserGameLayers({ layered: [library] })).toThrow(
        `phaserGameLayers()'s layered takes only a library's package, as @fz/<lib>, whose entries are @fz/<lib>/<layer>/<entry>, not "${library}"`,
      );
    },
  );

  it("refuses to lay out @fz/core, whose entries every layer takes already", () => {
    expect(() => phaserGameLayers({ layered: ["@fz/core"] })).toThrow(
      "phaserGameLayers()'s layered can't lay out @fz/core",
    );
  });
});

describe("phaserGameLayers({ exact })", () => {
  /** The rule each of exact arithmetic's refusals breaks. */
  const SYNTAX = "no-restricted-syntax";

  /** A row of a table: what it names, and a module of the rules that uses it. */
  type Row = readonly [name: string, code: string];

  /** What exact arithmetic keeps off the rules. */
  const KEPT_OFF: readonly Row[] = [
    ["Math.sin()", "export const read = Math.sin(1);\n"],
    ["Math.cos()", "export const read = Math.cos(1);\n"],
    ["Math.tan()", "export const read = Math.tan(1);\n"],
    ["Math.atan()", "export const read = Math.atan(1);\n"],
    ["Math.atan2()", "export const read = Math.atan2(1, 2);\n"],
    ["Math.hypot()", "export const read = Math.hypot(3, 4);\n"],
    ["Math.pow()", "export const read = Math.pow(2, 3);\n"],
    ["Math.exp()", "export const read = Math.exp(1);\n"],
    ["Math.log()", "export const read = Math.log(2);\n"],
    ["Math.cbrt()", "export const read = Math.cbrt(8);\n"],
    [
      "Math.clz32(), though exact, until someone checks it",
      "export const read = Math.clz32(1);\n",
    ],
    ["Math.PI", "export const read = Math.PI;\n"],
    [
      "a function Math gains later, named like an exact one",
      "declare global {\n  interface Math {\n    signbit(x: number): boolean;\n  }\n}\nexport const read = Math.signbit(-1);\n",
    ],
    [
      "a member of Math reached by a value of its name",
      'const name = "sqrt";\nexport const read = Math[name](4);\n',
    ],
    [
      "Math taken apart",
      "const { sqrt } = Math;\nexport const read = sqrt(4);\n",
    ],
    ["Math named again", "const M = Math;\nexport const read = M.sqrt(4);\n"],
    ["**", "export const read = 2 ** 3;\n"],
    ["**=", "let read = 2;\nread **= 3;\nexport { read };\n"],
  ];

  /** What exact arithmetic lets the rules use. */
  const LET_BY: readonly Row[] = [
    ...[
      "abs",
      "ceil",
      "floor",
      "fround",
      "max",
      "min",
      "round",
      "sign",
      "sqrt",
      "trunc",
    ].map((name): Row => [
      `Math.${name}()`,
      `export const read = Math.${name}(-1.5);\n`,
    ]),
    ["+ - * /", "export const read = ((1 + 2 - 3) * 4) / 5;\n"],
  ];

  /**
   * Returns the file of the rules a row's module is written to, named by its
   * place in its table.
   */
  function rowFile(row: number): string {
    return `src/rules/row_${String(row)}.ts`;
  }

  /** Returns a table's modules, each in its row's file. */
  function rowFiles(table: readonly Row[]): Readonly<Record<string, string>> {
    return Object.fromEntries(
      table.map(([, code], row) => [rowFile(row), code]),
    );
  }

  /** Returns a table's rows' names, each with its row's file. */
  function rowCases(table: readonly Row[]): [string, string][] {
    return table.map(([name], row) => [name, rowFile(row)]);
  }

  let keptOff: Record<string, string[]> = {};
  let letBy: Record<string, string[]> = {};

  // Each table is linted once, as one program with each row's module a file
  // of its own, so its cases share a lint rather than taking one each. The
  // two lints can take longer than a case's 5 s on a busy machine, so they
  // run before the cases, under a limit of their own.
  beforeAll(async () => {
    keptOff = await lint(rowFiles(KEPT_OFF), phaserGameLayers({ exact: true }));
    letBy = await lint(rowFiles(LET_BY), phaserGameLayers({ exact: true }));
  }, 30_000);

  it.each(rowCases(KEPT_OFF))("keeps the rules off %s", (_, file) => {
    expect(keptOff[file]).toEqual([SYNTAX]);
  });

  it.each(rowCases(LET_BY))("lets the rules use %s", (_, file) => {
    expect(letBy[file]).toEqual([]);
  });

  it("holds the files a game names as the rules are to exact arithmetic too", async () => {
    const code = "export const read = Math.sin(1);\n";

    const problems = await lint(
      { "src/testing/autopilot.ts": code, "src/testing/fields.ts": code },
      (root) =>
        phaserGameLayers({
          exact: true,
          heldAsRules: { root, files: ["src/testing/autopilot.ts"] },
        }),
    );

    expect(problems).toEqual({
      "src/testing/autopilot.ts": [SYNTAX],
      "src/testing/fields.ts": [],
    });
  });

  it("holds a file held as the rules are to exact arithmetic in the view's folder too", async () => {
    const code = "export const read = Math.sin(1);\n";

    const problems = await lint(
      { "src/view/autopilot.ts": code, "src/view/paint.ts": code },
      (root) =>
        phaserGameLayers({
          exact: true,
          heldAsRules: { root, files: ["src/view/autopilot.ts"] },
        }),
    );

    expect(problems).toEqual({
      "src/view/autopilot.ts": [SYNTAX],
      "src/view/paint.ts": [],
    });
  });

  it("leaves the view, the rules' specs and the scene their sines", async () => {
    const code = "export const read = Math.sin(1) ** 2;\n";

    const problems = await lint(
      {
        "src/view/paint.ts": code,
        "src/rules/run.spec.ts": code,
        "src/scene/belt.ts": code,
      },
      phaserGameLayers({ exact: true }),
    );

    expect(problems).toEqual({
      "src/view/paint.ts": [],
      "src/rules/run.spec.ts": [],
      "src/scene/belt.ts": [],
    });
  });

  it("leaves the rules every function of Math unless asked", async () => {
    const problems = await lint(
      { "src/rules/run.ts": "export const read = Math.sin(Math.PI) ** 2;\n" },
      phaserGameLayers(),
    );

    expect(problems["src/rules/run.ts"]).toEqual([]);
  });
});
