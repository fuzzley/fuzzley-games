import { templates } from "./index.ts";
import {
  FIRST_LINT_TIMEOUT_MS,
  PHASER_TYPES,
  READS_GLOBAL_PHASER,
  lint,
} from "../../testing/eslint_harness.ts";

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

  it("lets extra elementsContentAllowList directives through alongside Pause and Sound", async () => {
    const problems = await lint(
      {
        "extra/thing.html": [
          '<button type="button" fzBarPause outcome="playing"></button>',
          '<button type="button" fzBarSound [soundOn]="true"></button>',
          '<button type="button" fzFastForward></button>',
          '<button type="button" appDrop></button>',
          "",
        ].join("\n"),
      },
      templates({
        files: ["extra/**/*.html"],
        elementsContentAllowList: ["fzFastForward", "appDrop"],
      }),
    );

    expect(problems["extra/thing.html"]).toEqual([]);
  });

  it("still refuses unlisted empty buttons and custom template rules when elementsContentAllowList is given", async () => {
    const problems = await lint(
      {
        "extra/thing.html": [
          '<button type="button" appOther></button>',
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M0 0" /></svg>',
          '<button type="button" title="Close" aria-label="Close">x</button>',
          "",
        ].join("\n"),
      },
      templates({
        files: ["extra/**/*.html"],
        elementsContentAllowList: ["appDrop"],
      }),
    );

    expect(problems["extra/thing.html"]).toEqual([
      "@angular-eslint/template/elements-content",
      "fz-template/no-inline-svg",
      "fz-template/no-repeated-name",
    ]);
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
