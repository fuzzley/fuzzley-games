// @vitest-environment jsdom
import { recordingPrinter } from "@fz/dev/script";
import { checkLayout, inspectBoard } from "./check-layout.mjs";
import { type Box, measure } from "./testing/measure";

/** Describes a Sudoku page as {@link inspectBoard} measures it. */
interface Laid {
  readonly window: readonly [width: number, height: number];
  readonly board: Box;
  readonly pad: Box;
  readonly square: readonly [width: number, height: number];
  readonly squareCount?: number;
  readonly oddSquare?: readonly [index: number, width: number, height: number];
}

/** A board and its pad on a phone portrait (390 × 844), each in the window. */
const PORTRAIT: Laid = {
  window: [390, 844],
  board: [3, 120, 384, 384],
  pad: [3, 540, 384, 120],
  square: [42, 42],
};

/** Lays out a Sudoku page in jsdom for {@link inspectBoard}. */
function lay(laid: Laid): void {
  vi.stubGlobal("innerWidth", laid.window[0]);
  vi.stubGlobal("innerHeight", laid.window[1]);
  const squares = '<div role="gridcell"></div>'.repeat(laid.squareCount ?? 81);
  document.body.innerHTML = `
    <div role="grid">${squares}</div>
    <app-pad></app-pad>`;
  const board = document.querySelector('[role="grid"]');
  const pad = document.querySelector("app-pad");
  if (!board || !pad) throw new Error("Missing element.");
  measure(board, laid.board);
  measure(pad, laid.pad);
  document.querySelectorAll('[role="gridcell"]').forEach((square, index) => {
    const [width, height] =
      laid.oddSquare?.[0] === index
        ? [laid.oddSquare[1], laid.oddSquare[2]]
        : laid.square;
    measure(square, [0, 0, width, height]);
  });
}

/** Lays out a page with overrides over {@link PORTRAIT} and inspects it. */
function inspected(overrides: Partial<Laid> = {}): string[] {
  lay({ ...PORTRAIT, ...overrides });
  return inspectBoard();
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("inspectBoard", () => {
  it("finds nothing wrong with the board and the pad on phone portrait", () => {
    expect(inspected()).toEqual([]);
  });

  it("finds nothing wrong with the pad beside the board on a roomy window", () => {
    expect(
      inspected({
        window: [1280, 800],
        board: [200, 100, 600, 600],
        pad: [840, 100, 240, 600],
        square: [66, 66],
      }),
    ).toEqual([]);
  });

  it("allows a pixel's rounding at the window's far edges", () => {
    expect(inspected({ pad: [3, 540, 388, 305] })).toEqual([]);
  });

  it("reports a missing board", () => {
    document.body.innerHTML = "<app-pad></app-pad>";

    expect(inspectBoard()).toEqual(["The board or the pad is missing."]);
  });

  it("reports a missing pad", () => {
    document.body.innerHTML = '<div role="grid"></div>';

    expect(inspectBoard()).toEqual(["The board or the pad is missing."]);
  });

  it("reports a board that is not square", () => {
    expect(inspected({ board: [3, 120, 384, 380] })).toEqual([
      "The board is 384px by 380px, not square.",
    ]);
  });

  it("reports the wrong number of squares", () => {
    expect(inspected({ squareCount: 80 })).toEqual([
      "The board has 80 squares, not 81.",
    ]);
  });

  it("reports a board with no squares", () => {
    expect(inspected({ squareCount: 0 })).toEqual([
      "The board has 0 squares, not 81.",
    ]);
  });

  it("reports a square wider than the rest", () => {
    expect(inspected({ oddSquare: [40, 45, 42] })).toEqual([
      "The board's squares aren't all one size.",
    ]);
  });

  it("reports a square taller than the rest", () => {
    expect(inspected({ oddSquare: [40, 42, 45] })).toEqual([
      "The board's squares aren't all one size.",
    ]);
  });

  it.each<[string, Partial<Laid>, string]>([
    ["left", { board: [-2, 120, 384, 384] }, "board"],
    ["top", { board: [3, -2, 384, 384] }, "board"],
    ["right", { pad: [8, 540, 384, 120] }, "pad"],
    ["bottom", { pad: [3, 730, 384, 120] }, "pad"],
  ])(
    "reports a part running out of the window's %s",
    (_edge, overrides, part) => {
      expect(inspected(overrides)).toEqual([
        `The ${part} runs out of the window.`,
      ]);
    },
  );
});

describe("checkLayout", () => {
  it("prints the usage naming Sudoku and exits with 0", async () => {
    const printer = recordingPrinter();

    const code = await checkLayout(["--help"], printer);

    expect({ code, out: printer.out, err: printer.err }).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          /^Usage: yarn check:layout[^]*Checks Sudoku's layout/,
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints an error and usage and exits with 2 on invalid --pages before Chrome starts", async () => {
    const printer = recordingPrinter();

    const code = await checkLayout(["--pages", "0"], printer);

    expect({ code, out: printer.out, err: printer.err }).toEqual({
      code: 2,
      out: [],
      err: [
        expect.stringMatching(
          /^--pages takes a whole number from 1, not "0"\.\n\nUsage: yarn check:layout/,
        ) as unknown,
      ],
    });
  });
});
