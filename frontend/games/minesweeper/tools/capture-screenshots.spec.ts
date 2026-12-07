// @vitest-environment jsdom
import { recordingPrinter } from "@fz/dev/script";
import { showing } from "../src/rules/describe";
import { type Field, reveal, toggleFlag } from "../src/rules/field";
import { fieldFrom } from "../src/testing/field_picture";
import { describePage, playOpening, run } from "./capture-screenshots.mjs";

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

/** A 6×6 field with a clear center, a hidden safe corner behind a mine at (0,4), and a walled-off bottom-left corner so it stays in play. */
const OPENING_FIELD = [
  "*...*.",
  "......",
  "......",
  "......",
  "**....",
  ".*....",
] as const;

/** Returns the field index of the square an event targeted, or null. */
function squareIndex(event: Event): number | null {
  if (!(event.target instanceof Element)) return null;
  const raw =
    event.target.closest<HTMLElement>("[data-index]")?.dataset["index"];
  return raw === undefined ? null : Number(raw);
}

/**
 * Mounts a Minesweeper board in the document backed by the real rules so
 * clicks reveal squares and right-clicks toggle flags, updating each cell
 * element in place as Angular's `@for (...; track cell.index)` does.
 */
function mountBoard(initial: Field): void {
  let field = initial;
  const board = document.createElement("div");
  board.className = "board";
  board.style.setProperty("--cols", String(field.size.cols));
  const cells = field.squares.map((_, index) => {
    const cell = document.createElement("div");
    cell.dataset["index"] = String(index);
    board.append(cell);
    return cell;
  });
  const sync = (): void => {
    cells.forEach((cell, index) => {
      const shown = showing(field, index);
      cell.dataset["show"] = shown;
      if (shown === "number" && field.layout) {
        cell.dataset["n"] = String(field.layout.counts[index]);
      } else {
        delete cell.dataset["n"];
      }
    });
  };
  board.addEventListener("click", (event) => {
    const index = squareIndex(event);
    if (index !== null) {
      field = reveal(field, index);
      sync();
    }
  });
  board.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    const index = squareIndex(event);
    if (index !== null) {
      field = toggleFlag(field, index);
      sync();
    }
  });
  sync();
  document.body.replaceChildren(board);
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("run", () => {
  it("prints the usage naming Minesweeper and its default port, and exits with 0", async () => {
    expect(await ran(["--help"])).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          /^Usage: yarn capture:screenshots[^]*of Minesweeper[^]*\(default: http:\/\/localhost:9001\/\)/,
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints an error and usage and exits with 2 on an unknown option before Chrome starts", async () => {
    expect(await ran(["--port", "9001"])).toEqual({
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
  it("returns zeros when no board is mounted", async () => {
    expect(await playOpening(0.45)).toEqual({
      open: 0,
      flagged: 0,
      tripped: 0,
    });
  });

  it("reveals the middle, deduces forced mines and safe squares, and trips the last flag", async () => {
    mountBoard(fieldFrom(OPENING_FIELD));

    const opening = await playOpening(0.9);

    expect(opening).toEqual({ open: 30 / 36, flagged: 4, tripped: 1 });
  });

  it("stops once the target share of the field is cleared", async () => {
    mountBoard(fieldFrom(OPENING_FIELD));

    const opening = await playOpening(0.5);

    expect(opening).toEqual({ open: 29 / 36, flagged: 0, tripped: 0 });
  });
});

describe("describePage", () => {
  it("reads the board count, tripped mines, open dialogs and clock time", () => {
    document.body.innerHTML = `
      <dl>
        <dt>Mines</dt><dd>38</dd>
        <dt>Time</dt><dd>1:24</dd>
      </dl>
      <div class="board">
        <div data-show="tripped"></div>
        <div data-show="hidden"></div>
      </div>
      <dialog open></dialog>`;

    expect(describePage()).toEqual({
      boards: 1,
      tripped: 1,
      openDialogs: 1,
      time: "1:24",
    });
  });

  it("returns empty time and zero counts on an empty page", () => {
    expect(describePage()).toEqual({
      boards: 0,
      tripped: 0,
      openDialogs: 0,
      time: "",
    });
  });
});
