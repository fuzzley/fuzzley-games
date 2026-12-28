// @vitest-environment jsdom
import {
  type LayoutCheck,
  type LayoutProblem,
  SHAPES,
  type Shape,
  liesInside,
  liesOver,
} from "@fz/dev/layout";
import { recordingPrinter } from "@fz/dev/script";
import {
  HARD_SETTINGS,
  PORTRAIT_SHAPES,
  checkLayout,
  checkMinesweeperLayout,
  inspectBoard,
  preparePage,
} from "./check-layout.mjs";

/** A rectangle in CSS px from the window's top left. */
type Box = readonly [left: number, top: number, width: number, height: number];

/** Describes a Minesweeper page as {@link inspectBoard} measures it. */
interface Laid {
  readonly window: readonly [width: number, height: number];
  readonly keptDifficulty: string | null;
  readonly bar: Box;
  readonly stage: Box;
  readonly stageOverflow: readonly [x: string, y: string];
  readonly title: {
    readonly hidden: boolean;
    readonly clientWidth: number;
    readonly scrollWidth: number;
  };
  readonly rows: number;
  readonly cols: number;
  readonly board: Box;
  readonly cell: readonly [width: number, height: number];
  readonly squareCount?: number;
  readonly oddSquare?: readonly [index: number, width: number, height: number];
}

/** A Medium board (16 × 16) on a phone portrait (390 × 844), fitting exactly. */
const MEDIUM_PORTRAIT: Laid = {
  window: [390, 844],
  keptDifficulty: null,
  bar: [0, 784, 390, 60],
  stage: [0, 0, 390, 784],
  stageOverflow: ["auto", "auto"],
  title: { hidden: true, clientWidth: 1, scrollWidth: 110 },
  rows: 16,
  cols: 16,
  board: [0, 197, 390, 390],
  cell: [22, 22],
};

/** A Hard board turned on end (30 × 16) on a phone portrait (390 × 844). */
const HARD_PORTRAIT: Laid = {
  ...MEDIUM_PORTRAIT,
  keptDifficulty: "hard",
  rows: 30,
  cols: 16,
  board: [0, 29, 390, 726],
};

/** Measures an element as Chrome would. */
function measure(element: Element, [left, top, width, height]: Box): void {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(left, top, width, height),
  );
}

/** Lays out a Minesweeper page in jsdom for {@link inspectBoard}. */
function lay(laid: Laid): void {
  vi.stubGlobal("innerWidth", laid.window[0]);
  vi.stubGlobal("innerHeight", laid.window[1]);
  const count = laid.squareCount ?? laid.rows * laid.cols;
  const cells = '<div role="gridcell"></div>'.repeat(count);
  const titleClass = laid.title.hidden ? "title fz-visually-hidden" : "title";
  document.body.innerHTML = `
    <main class="stage" style="overflow-x: ${laid.stageOverflow[0]}; overflow-y: ${laid.stageOverflow[1]}">
      <div role="grid" style="--rows: ${String(laid.rows)}; --cols: ${String(laid.cols)}">
        ${cells}
      </div>
    </main>
    <fz-game-bar>
      <h1 class="${titleClass}">Minesweeper</h1>
    </fz-game-bar>`;
  const stage = document.querySelector("main.stage");
  const bar = document.querySelector("fz-game-bar");
  const board = document.querySelector('[role="grid"]');
  const title = document.querySelector("fz-game-bar .title");
  if (!stage || !bar || !board || !title) throw new Error("Missing element.");
  measure(stage, laid.stage);
  measure(bar, laid.bar);
  measure(board, laid.board);
  Object.defineProperty(title, "clientWidth", {
    value: laid.title.clientWidth,
  });
  Object.defineProperty(title, "scrollWidth", {
    value: laid.title.scrollWidth,
  });
  document.querySelectorAll('[role="gridcell"]').forEach((cell, index) => {
    const [w, h] =
      laid.oddSquare?.[0] === index
        ? [laid.oddSquare[1], laid.oddSquare[2]]
        : laid.cell;
    measure(cell, [0, 0, w, h]);
  });
  Reflect.set(window, "keptDifficulty", laid.keptDifficulty);
}

/** Lays out a page with overrides over {@link MEDIUM_PORTRAIT} and inspects it. */
function inspected(overrides: Partial<Laid> = {}): string[] {
  lay({ ...MEDIUM_PORTRAIT, ...overrides });
  return inspectBoard();
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  Reflect.deleteProperty(window, "keptDifficulty");
  document.body.innerHTML = "";
});

describe("inspectBoard", () => {
  it("finds nothing wrong with Medium on phone portrait", () => {
    expect(inspected()).toEqual([]);
  });

  it("finds nothing wrong with Hard turned on end on phone portrait", () => {
    expect(inspected(HARD_PORTRAIT)).toEqual([]);
  });

  it("finds nothing wrong with Medium on phone landscape beside a vertical rail", () => {
    expect(
      inspected({
        window: [844, 390],
        bar: [780, 0, 64, 390],
        stage: [0, 0, 780, 390],
        board: [195, 0, 390, 390],
      }),
    ).toEqual([]);
  });

  it("finds nothing wrong with Hard on a roomy landscape window", () => {
    expect(
      inspected({
        window: [1280, 800],
        keptDifficulty: "hard",
        bar: [0, 0, 1280, 64],
        stage: [0, 64, 1280, 736],
        title: { hidden: false, clientWidth: 110, scrollWidth: 110 },
        rows: 16,
        cols: 30,
        board: [200, 100, 726, 390],
      }),
    ).toEqual([]);
  });

  it("finds nothing wrong when the board overflows a scrolling stage on a small phone", () => {
    expect(
      inspected({
        window: [375, 553],
        bar: [0, 493, 375, 60],
        stage: [0, 0, 375, 493],
        board: [0, 51, 390, 390],
      }),
    ).toEqual([]);
  });

  it("reports missing structural elements", () => {
    document.body.innerHTML = "";

    expect(inspectBoard()).toEqual([
      "The stage, the bar or the board is missing.",
    ]);
  });

  it("reports a visible bar title cut short", () => {
    expect(
      inspected({
        title: { hidden: false, clientWidth: 80, scrollWidth: 110 },
      }),
    ).toEqual([
      "The bar cuts the game's name short: 80 of its 110 CSS px show.",
    ]);
  });

  it("reports the stage running out of the window", () => {
    expect(inspected({ stage: [0, 0, 392, 784] })).toEqual([
      "The stage runs out of the window.",
    ]);
  });

  it("reports the stage overlapping the game bar", () => {
    expect(inspected({ stage: [0, 0, 390, 800] })).toEqual([
      "The stage overlaps the game bar.",
    ]);
  });

  it("reports a game bar with no size", () => {
    expect(inspected({ bar: [0, 784, 0, 0] })).toEqual([
      "The game bar has no size.",
    ]);
  });

  it("reports a collapsed or shrunken stage instead of silently accepting scrolling", () => {
    expect(
      inspected({ stage: [0, 0, 300, 300], board: [0, 0, 390, 390] }),
    ).toEqual([
      "The stage is 300px by 300px, smaller than the 390px by 784px the bar leaves.",
    ]);
  });

  it("reports a shrunken stage beside a vertical rail", () => {
    expect(
      inspected({
        window: [844, 390],
        bar: [780, 0, 64, 390],
        stage: [0, 0, 600, 390],
        board: [0, 0, 390, 390],
      }),
    ).toEqual([
      "The stage is 600px by 390px, smaller than the 780px by 390px the bar leaves.",
    ]);
  });

  it("reports a Hard field that did not turn on end on an upright phone", () => {
    expect(
      inspected({
        ...HARD_PORTRAIT,
        rows: 16,
        cols: 30,
        board: [0, 29, 726, 390],
      }),
    ).toEqual([
      "The board is 16 rows by 30 columns, not 30 by 16.",
      "The turned board is 726px wide by 390px tall, not taller than wide.",
      "The board runs horizontally out of the stage.",
    ]);
  });

  it("reports a wide Hard field on landscape that is not wider than tall", () => {
    expect(
      inspected({
        window: [1280, 800],
        keptDifficulty: "hard",
        bar: [0, 0, 1280, 64],
        stage: [0, 64, 1280, 736],
        rows: 16,
        cols: 30,
        board: [200, 100, 390, 420],
      }),
    ).toEqual([
      "The wide board is 390px wide by 420px tall, not wider than tall.",
    ]);
  });

  it("reports a Medium board that is not square", () => {
    expect(inspected({ board: [0, 197, 390, 380] })).toEqual([
      "The board is 390px by 380px, not square.",
    ]);
  });

  it("reports the wrong number of squares", () => {
    expect(inspected({ squareCount: 100 })).toEqual([
      "The board has 100 squares, not 256.",
    ]);
  });

  it("reports non-square cells", () => {
    expect(inspected({ cell: [24, 22] })).toEqual([
      "A square is 24px by 22px, not square.",
    ]);
  });

  it("reports mismatched cell sizes", () => {
    expect(inspected({ oddSquare: [5, 25, 22] })).toEqual([
      "The board's squares aren't all one size.",
    ]);
  });

  it("reports cells smaller than the 22px minimum", () => {
    expect(inspected({ cell: [20, 20] })).toEqual([
      "A square is 20px by 20px, under 22px.",
    ]);
  });

  it("reports a board running past the far edges of a stage large enough to hold it", () => {
    expect(inspected({ board: [5, 500, 390, 390] })).toEqual([
      "The board runs horizontally out of the stage.",
      "The board runs vertically out of the stage.",
    ]);
  });

  it("reports start-edge clipping even when the stage scrolls", () => {
    expect(
      inspected({
        ...HARD_PORTRAIT,
        window: [375, 553],
        bar: [0, 493, 375, 60],
        stage: [0, 0, 375, 493],
        board: [-10, -8, 390, 726],
      }),
    ).toEqual([
      "The board is clipped on the left of the stage.",
      "The board is clipped on the top of the stage.",
    ]);
  });

  it("reports a stage that does not scroll when the board exceeds it", () => {
    expect(
      inspected({
        ...HARD_PORTRAIT,
        window: [375, 553],
        bar: [0, 493, 375, 60],
        stage: [0, 0, 375, 493],
        stageOverflow: ["hidden", "hidden"],
        board: [0, 0, 390, 726],
      }),
    ).toEqual([
      "The board is wider than the stage, and the stage does not scroll horizontally.",
      "The board is taller than the stage, and the stage does not scroll vertically.",
    ]);
  });
});

describe("preparePage", () => {
  it("records null difficulty and leaves storage empty for the default pass", () => {
    preparePage(null, null);

    expect(localStorage.getItem(HARD_SETTINGS.key)).toBeNull();
    expect(Reflect.get(window, "keptDifficulty")).toBeNull();
  });

  it("stores Hard settings and records the hard difficulty", () => {
    preparePage("hard", HARD_SETTINGS);

    expect(localStorage.getItem(HARD_SETTINGS.key)).toBe(HARD_SETTINGS.stored);
    expect(Reflect.get(window, "keptDifficulty")).toBe("hard");
  });
});

describe("checkMinesweeperLayout", () => {
  it("checks all shapes for Medium and upright phone shapes for Hard, labelling Hard problems", async () => {
    const calls: {
      readonly url: string;
      readonly shapes: readonly Shape[];
      readonly args: readonly unknown[];
      readonly helpers: LayoutCheck["helpers"];
    }[] = [];
    const runShapes = (
      check: LayoutCheck<Parameters<typeof preparePage>>,
      shapes: readonly Shape[],
    ): Promise<LayoutProblem[]> => {
      const args =
        check.before && typeof check.before !== "function"
          ? check.before.args
          : [];
      calls.push({ url: check.url, shapes, args, helpers: check.helpers });
      const difficulty = args[0];
      return Promise.resolve(
        difficulty === "hard"
          ? [{ shape: "phone portrait", problem: "board clipped" }]
          : [{ shape: "roomy", problem: "title cut" }],
      );
    };

    const problems = await checkMinesweeperLayout(
      "http://localhost:9010/",
      runShapes,
    );

    expect(calls).toEqual([
      {
        url: "http://localhost:9010/",
        shapes: SHAPES,
        args: [null, null],
        helpers: [liesInside, liesOver],
      },
      {
        url: "http://localhost:9010/",
        shapes: PORTRAIT_SHAPES,
        args: ["hard", HARD_SETTINGS],
        helpers: [liesInside, liesOver],
      },
    ]);
    expect(PORTRAIT_SHAPES.map((shape) => shape.name)).toEqual([
      "phone portrait",
      "small phone portrait",
    ]);
    expect(problems).toEqual([
      { shape: "roomy", problem: "title cut" },
      { shape: "phone portrait, Hard", problem: "board clipped" },
    ]);
  });
});

describe("checkLayout", () => {
  it("prints the usage naming Minesweeper and exits with 0", async () => {
    const printer = recordingPrinter();

    const code = await checkLayout(["--help"], printer);

    expect({ code, out: printer.out, err: printer.err }).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          /^Usage: yarn check:layout[^]*Checks Minesweeper's layout/,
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
