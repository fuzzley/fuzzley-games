// @vitest-environment jsdom
import { recordingPrinter } from "@fz/dev/script";
import { CELLS, colOf, rowOf } from "../src/rules/cells";
import { describeSquare } from "../src/rules/describe";
import { type Grid, toggleNote } from "../src/rules/grid";
import { type Hint, fillHint, hintFor } from "../src/rules/hint";
import { EASY, gridFrom } from "../src/testing/grid_picture";
import { describePage, playOpening, run } from "./capture-screenshots.mjs";
import { measure } from "./testing/measure";

/** Runs `run()` with a recording printer and an unreachable server. */
async function ran(
  args: readonly string[],
): Promise<{ code: number; out: readonly string[]; err: readonly string[] }> {
  const printer = recordingPrinter();
  const code = await run(args, {
    ...printer,
    answers: () => Promise.resolve(false),
  });
  return { code, out: printer.out, err: printer.err };
}

/**
 * Mounts a Sudoku board in the document backed by the real rules, as the
 * game's board answers what the opening does: H shows a hint and fills in
 * the one showing, a click selects a square, and Shift with a digit notes
 * it there, each square's label kept as the board writes it.
 */
function mountBoard(initial: Grid): void {
  let grid = initial;
  let hint: Hint | null = null;
  let selected = 0;
  const board = document.createElement("div");
  board.setAttribute("role", "grid");
  const squares = Array.from({ length: CELLS }, (_, index) => {
    const square = document.createElement("div");
    square.setAttribute("role", "gridcell");
    square.dataset["row"] = String(rowOf(index));
    square.dataset["col"] = String(colOf(index));
    square.addEventListener("click", () => {
      selected = index;
    });
    board.append(square);
    return square;
  });
  const sync = (): void => {
    squares.forEach((square, index) => {
      square.setAttribute("aria-label", describeSquare(grid, index, false));
    });
  };
  board.addEventListener("keydown", (event) => {
    const digit = /^Digit([1-9])$/.exec(event.code)?.[1];
    if (event.key === "h" && hint) {
      grid = fillHint(grid, hint, { clearNotes: true });
      hint = null;
    } else if (event.key === "h") {
      hint = hintFor(grid);
    } else if (digit !== undefined && event.shiftKey) {
      grid = toggleNote(grid, selected, Number(digit));
    }
    sync();
  });
  sync();
  document.body.replaceChildren(board);
}

/** Returns the labels of the squares shown, in order. */
function labels(): (string | null)[] {
  return [...document.querySelectorAll('[role="gridcell"]')].map((square) =>
    square.getAttribute("aria-label"),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("run", () => {
  it("prints the usage naming Sudoku and its default port, and exits with 0", async () => {
    expect(await ran(["--help"])).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          /^Usage: yarn capture:screenshots[^]*of Sudoku[^]*\(default: http:\/\/localhost:9002\/\)/,
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints an error and usage and exits with 2 on an unknown option before Chrome starts", async () => {
    expect(await ran(["--port", "9002"])).toEqual({
      code: 2,
      out: [],
      err: [
        expect.stringMatching(
          /^Unknown option '--port'[^]*\n\nUsage: yarn capture:screenshots/,
        ) as unknown,
      ],
    });
  });

  it("exits with 1 when nothing answers at the server before Chrome starts", async () => {
    expect(await ran(["--url", "http://game.test/"])).toEqual({
      code: 1,
      out: [],
      err: [
        "Nothing answers at http://game.test/; start the game with yarn dev.",
      ],
    });
  });
});

describe("playOpening", () => {
  it("fills and notes nothing when no board shows", async () => {
    expect(await playOpening(14, 5)).toEqual({ filled: 0, noted: 0 });
  });

  it("fills in as many hints as asked, then notes the candidates of the first blanks left", async () => {
    mountBoard(gridFrom(EASY));

    const opening = await playOpening(3, 2);

    expect({ opening, first: labels().slice(0, 3) }).toEqual({
      opening: { filled: 3, noted: 2 },
      first: ["6", "Blank, notes 1 9", "Blank, notes 1 9"],
    });
  });

  it("notes only the blanks there are", async () => {
    mountBoard(gridFrom(EASY));

    const opening = await playOpening(0, CELLS);

    expect(opening).toEqual({ filled: 0, noted: 45 });
  });
});

describe("describePage", () => {
  it("selects a digit in the board's middle row and reads what the page shows", async () => {
    document.body.innerHTML = `
      <dl>
        <dt>Mistakes</dt><dd>0</dd>
        <dt>Time</dt><dd>5:12</dd>
      </dl>
      <div class="board">
        ${'<div role="gridcell" aria-label="Blank, notes 1 2"></div>'.repeat(37)}
        <div role="gridcell" aria-label="7, given"></div>
        ${'<div role="gridcell" aria-label="Blank"></div>'.repeat(43)}
      </div>
      <app-pad></app-pad>
      <dialog open></dialog>`;
    const board = document.querySelector(".board");
    const pad = document.querySelector("app-pad");
    if (!board || !pad) throw new Error("Missing element.");
    measure(board, [100, 50, 400, 400]);
    measure(pad, [80, 470, 440, 120]);
    const clicked: (string | null)[] = [];
    board.addEventListener("click", (event) => {
      if (event.target instanceof Element) {
        clicked.push(event.target.getAttribute("aria-label"));
      }
    });

    const shown = await describePage();

    expect({ shown, clicked }).toEqual({
      shown: {
        boards: 1,
        noted: 37,
        openDialogs: 1,
        time: "5:12",
        room: { left: 80, top: 50, width: 440, height: 540 },
      },
      clicked: ["7, given"],
    });
  });

  it("returns an empty time and zero counts on an empty page", async () => {
    expect(await describePage()).toEqual({
      boards: 0,
      noted: 0,
      openDialogs: 0,
      time: "",
      room: { left: 0, top: 0, width: 0, height: 0 },
    });
  });
});
