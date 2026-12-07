import { exactMath } from "./index.ts";
import { FIRST_LINT_TIMEOUT_MS, lint } from "../../testing/eslint_harness.ts";

/** The rule each of exact arithmetic's refusals breaks. */
const SYNTAX = "no-restricted-syntax";

/** A row of a table: what it names, and a module that uses it. */
type Row = readonly [name: string, code: string];

/** What standalone `exactMath()` refuses. */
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
  ["Math.random()", "export const read = Math.random();\n"],
  ["Math.imul()", "export const read = Math.imul(7, 9);\n"],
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

/** What standalone `exactMath()` lets by. */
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

/** Returns the file a row's module is written to, under `src/exact/`. */
function rowFile(row: number): string {
  return `src/exact/row_${String(row)}.ts`;
}

/** Returns a table's modules, each in its row's file. */
function rowFiles(table: readonly Row[]): Readonly<Record<string, string>> {
  return Object.fromEntries(table.map(([, code], row) => [rowFile(row), code]));
}

/** Returns a table's rows' names, each with its row's file. */
function rowCases(table: readonly Row[]): [string, string][] {
  return table.map(([name], row) => [name, rowFile(row)]);
}

describe("exactMath", () => {
  let keptOff: Record<string, string[]> = {};
  let letBy: Record<string, string[]> = {};

  beforeAll(async () => {
    const preset = exactMath({ files: ["src/exact/**/*.ts"] });
    keptOff = await lint(rowFiles(KEPT_OFF), preset);
    letBy = await lint(rowFiles(LET_BY), preset);
  }, FIRST_LINT_TIMEOUT_MS);

  it.each(rowCases(KEPT_OFF))("keeps held files off %s", (_, file) => {
    expect(keptOff[file]).toEqual([SYNTAX]);
  });

  it.each(rowCases(LET_BY))("lets held files use %s", (_, file) => {
    expect(letBy[file]).toEqual([]);
  });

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
