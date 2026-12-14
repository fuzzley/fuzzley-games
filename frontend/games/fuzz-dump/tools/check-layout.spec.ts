// @vitest-environment jsdom
import { join } from "node:path";
import { DevToolsConnection } from "@fz/dev/chrome";
import {
  type LayoutCheck,
  type LayoutProblem,
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
} from "@fz/dev/layout";
import { COLUMNS, ROWS } from "../src/rules/tray/tray";
import {
  BOARD,
  LAYOUT_SCRIPT,
  checkFuzzDumpLayout,
  inspectSquares,
} from "./check-layout.mjs";

const FAKE_DEVTOOLS = new DevToolsConnection({
  send: () => undefined,
  close: () => undefined,
  addEventListener: () => undefined,
});

/** Where the whole board lies, as the board writes it in `data-board`: squares of 40 CSS px between rails of 6 over a floor of 4. */
const BOARD_RECT = { x: 20, y: 30, width: 332, height: 644 };

/** Lays a board out in the document, writing where its whole board and its squares lie, the squares as x, y, width and height, or not at all. */
function lay(squares: readonly number[] | null): void {
  const { x, y, width, height } = BOARD_RECT;
  const written = squares ? ` data-squares="${squares.join(" ")}"` : "";
  document.body.innerHTML = `<app-board data-board="${String(x)} ${String(y)} ${String(width)} ${String(height)}"${written}></app-board>`;
}

describe("check-layout", () => {
  describe("inspectSquares()", () => {
    it("finds nothing wrong with the rules' squares across and down inside the board", () => {
      lay([26, 30, COLUMNS * 40, ROWS * 40]);

      expect(inspectSquares()).toEqual([]);
    });

    it("finds squares short of the rules' rows", () => {
      lay([26, 30, COLUMNS * 40, (ROWS - 1) * 40]);

      expect(inspectSquares()).toEqual([
        "The squares are 320 by 600 CSS px, not 8 squares by 16.",
      ]);
    });

    it("finds squares that run off the board", () => {
      lay([40, 30, COLUMNS * 40, ROWS * 40]);

      expect(inspectSquares()).toEqual(["The squares run off the board."]);
    });

    it("finds a board that doesn't say where its squares lie", () => {
      lay(null);

      expect(inspectSquares()).toEqual([
        "app-board doesn't say where the squares lie (data-squares).",
      ]);
    });
  });

  it("checks the board once the canvas is ready, and hands back what it finds", async () => {
    const runs: { devtools: DevToolsConnection; check: LayoutCheck }[] = [];
    const found: LayoutProblem[] = [{ shape: "roomy", problem: "scrolled" }];
    const runCheck = (
      devtools: DevToolsConnection,
      check: LayoutCheck,
    ): Promise<LayoutProblem[]> => {
      runs.push({ devtools, check });
      return Promise.resolve(found);
    };

    const problems = await checkFuzzDumpLayout(
      FAKE_DEVTOOLS,
      "http://localhost:4173/",
      runCheck,
    );

    expect({ runs, problems }).toEqual({
      runs: [
        {
          devtools: FAKE_DEVTOOLS,
          check: {
            url: "http://localhost:4173/",
            ready: PHASER_CANVAS_READY,
            board: BOARD,
            inspect: inspectSquares,
          },
        },
      ],
      problems: found,
    });
  });

  it("names the game, its folder, the check it runs and where its layout holds", () => {
    expect(LAYOUT_SCRIPT).toEqual({
      game: "Fuzz Dump",
      root: join(import.meta.dirname, ".."),
      check: checkFuzzDumpLayout,
      holds: `at each shape and turn: ${PHASER_CHECKED_AT}`,
    });
  });
});
