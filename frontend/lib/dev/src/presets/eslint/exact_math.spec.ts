import type { Config } from "eslint/config";
import { exactMath, phaserGameLayers } from "./index.ts";
import { FIRST_LINT_TIMEOUT_MS, lint } from "../../testing/eslint_harness.ts";

/** The rule each of exact arithmetic's refusals breaks. */
const SYNTAX = "no-restricted-syntax";

/** A row of a table: what it names, and a module that uses it. */
type Row = readonly [name: string, code: string];

/** What exact arithmetic refuses, in every preset that holds code to it. */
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

/**
 * What exact arithmetic refuses, and a preset may refuse by a rule of its
 * own instead, with its own reason, so it is reported once: a number drawn
 * from no seed, and a seed mixed by hand.
 */
const KEPT_OFF_BY_OWN_RULE: readonly Row[] = [
  ["Math.random()", "export const read = Math.random();\n"],
  ["Math.imul()", "export const read = Math.imul(7, 9);\n"],
];

/** What exact arithmetic lets by, in every preset that holds code to it. */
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

/** Describes a preset that holds code to exact arithmetic, as the tables lint it. */
interface Holder {
  /** Names it in its cases' titles. */
  readonly name: string;
  /** The folder it holds, from the workspace's, where each row's module is written. */
  readonly folder: string;
  /** Its blocks. */
  readonly blocks: readonly Config[];
  /** The rule it keeps code off {@link KEPT_OFF_BY_OWN_RULE}'s rows by. */
  readonly ownRule: string;
}

/** Each preset that holds code to exact arithmetic. */
const HOLDERS: readonly Holder[] = [
  {
    name: "exactMath()",
    folder: "src/exact",
    blocks: exactMath({ files: ["src/exact/**/*.ts"] }),
    ownRule: SYNTAX,
  },
  {
    name: "phaserGameLayers({ exact })",
    folder: "src/rules",
    blocks: phaserGameLayers({ exact: true }),
    ownRule: "no-restricted-properties",
  },
];

/** Returns the file a row's module is written to, in a folder. */
function rowFile(folder: string, row: number): string {
  return `${folder}/row_${String(row)}.ts`;
}

/** Returns a table's modules, each in its row's file. */
function rowFiles(
  folder: string,
  table: readonly Row[],
): Readonly<Record<string, string>> {
  return Object.fromEntries(
    table.map(([, code], row) => [rowFile(folder, row), code]),
  );
}

/** Returns a table's rows' names, each with its row's file. */
function rowCases(folder: string, table: readonly Row[]): [string, string][] {
  return table.map(([name], row) => [name, rowFile(folder, row)]);
}

describe.each(HOLDERS)("$name", ({ folder, blocks, ownRule }) => {
  let keptOff: Record<string, string[]> = {};
  let keptOffByOwnRule: Record<string, string[]> = {};
  let letBy: Record<string, string[]> = {};

  // Each table is linted once, as one program with each row's module a file
  // of its own, so its cases share a lint rather than taking one each.
  beforeAll(async () => {
    keptOff = await lint(rowFiles(folder, KEPT_OFF), blocks);
    keptOffByOwnRule = await lint(
      rowFiles(folder, KEPT_OFF_BY_OWN_RULE),
      blocks,
    );
    letBy = await lint(rowFiles(folder, LET_BY), blocks);
  }, FIRST_LINT_TIMEOUT_MS);

  it.each(rowCases(folder, KEPT_OFF))("keeps held files off %s", (_, file) => {
    expect(keptOff[file]).toEqual([SYNTAX]);
  });

  it.each(rowCases(folder, KEPT_OFF_BY_OWN_RULE))(
    "keeps held files off %s, once",
    (_, file) => {
      expect(keptOffByOwnRule[file]).toEqual([ownRule]);
    },
  );

  it.each(rowCases(folder, LET_BY))("lets held files use %s", (_, file) => {
    expect(letBy[file]).toEqual([]);
  });
});

describe("exactMath({ files })", () => {
  it("leaves files it does not name free to use every function of Math and **", async () => {
    const problems = await lint(
      {
        "src/math.ts": "export const read = 2 ** 3;\n",
        "src/motion.ts": "export const read = Math.sin(Math.PI) ** 2;\n",
      },
      exactMath({ files: ["src/math.ts"] }),
    );

    expect(problems).toEqual({
      "src/math.ts": [SYNTAX],
      "src/motion.ts": [],
    });
  });
});
