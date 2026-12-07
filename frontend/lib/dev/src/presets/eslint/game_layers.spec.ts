import {
  type PhaserGameLayers,
  gameRules,
  phaserGameLayers,
  tests,
} from "./index.ts";
import {
  FENCE,
  FIRST_LINT_TIMEOUT_MS,
  PHASER_TYPES,
  READS_GLOBAL_PHASER,
  lint,
} from "../../testing/eslint_harness.ts";

// Run before the tests, so that what every lint shares is loaded under a
// limit of its own, not in whichever test comes first.
beforeAll(async () => {
  await lint({ "src/app.ts": "export const loaded = true;\n" });
}, FIRST_LINT_TIMEOUT_MS);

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
