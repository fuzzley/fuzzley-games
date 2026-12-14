#!/usr/bin/env node
/**
 * Checks Fuzz Dump's layout in a headless Chrome, which jsdom can't: the
 * build is served as `yarn preview` serves it and opened at each shape a
 * game is laid out for (`@fz/dev/layout`), and at the smallest phone, at
 * twice the pixels, and turned from upright to its side and back.
 *
 *   yarn build
 *   yarn check:layout
 *
 * At each shape the page must report no error and not scroll, and the
 * board, as `@fz/dev/layout` inspects one drawn with Phaser, must be drawn
 * on its canvas at the board's pixel ratio, `--across` squares by `--down`
 * with its rails and floor, in the window, where the placeholder drew it,
 * to the pixel, and inside the focus ring, its card on it. Its sky and tray
 * (`data-squares`) must be 8 squares across and 16 down, inside it. The
 * empty tray asks nothing more. It prints what is wrong and fails, or says
 * the layout holds.
 */
import { join } from "node:path";
import {
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  checkPhaserLayout,
  readRect,
  runLayoutScript,
} from "@fz/dev/layout";

/** @import { DevToolsConnection } from "@fz/dev/chrome" */
/**
 * @import {
 *   LayoutCheck,
 *   LayoutProblem,
 *   LayoutScript,
 *   PhaserBoard,
 * } from "@fz/dev/layout"
 */

/**
 * The board, as `@fz/dev/layout` inspects a board drawn with Phaser: the
 * whole board, its rails and floor beside and under its squares, as many
 * squares across and down as the board writes.
 *
 * @type {PhaserBoard}
 */
export const BOARD = {
  name: "board",
  element: "app-board",
  drawnAt: "data-board",
  across: "--across",
  down: "--down",
  placeholder: ".tray",
  ring: ".ring",
  card: ".card",
};

/**
 * Returns what is wrong with the sky and the tray beside what
 * `@fz/dev/layout` finds of the board: the board not saying where they lie
 * (`data-squares`), or they not 8 squares across and 16 down, or not inside
 * the board, each to half a pixel. It runs in the page, so it uses nothing
 * from this module, and reads the rectangles with `readRect()`, which is
 * sent with it.
 *
 * @returns {string[]}
 */
export function inspectSquares() {
  const across = 8;
  const down = 16;
  const element = document.querySelector("app-board");
  const squares = readRect(element?.getAttribute("data-squares") ?? null);
  if (!squares)
    return ["app-board doesn't say where the squares lie (data-squares)."];
  /** @type {string[]} */
  const problems = [];
  if (Math.abs(squares.height - (squares.width / across) * down) > 0.5) {
    problems.push(
      `The squares are ${String(squares.width)} by ${String(squares.height)} CSS px, not ${String(across)} squares by ${String(down)}.`,
    );
  }
  const board = readRect(element?.getAttribute("data-board") ?? null);
  if (
    board &&
    (squares.x < board.x - 0.5 ||
      squares.y < board.y - 0.5 ||
      squares.x + squares.width > board.x + board.width + 0.5 ||
      squares.y + squares.height > board.y + board.height + 0.5)
  ) {
    problems.push("The squares run off the board.");
  }
  return problems;
}

/**
 * Checks Fuzz Dump's layout: the board at each shape and turn.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @param {(devtools: DevToolsConnection, check: LayoutCheck) => Promise<LayoutProblem[]>} [runCheck]
 * @returns {Promise<LayoutProblem[]>}
 */
export function checkFuzzDumpLayout(
  devtools,
  url,
  runCheck = checkPhaserLayout,
) {
  return runCheck(devtools, {
    url,
    ready: PHASER_CANVAS_READY,
    board: BOARD,
    inspect: inspectSquares,
  });
}

/** @type {LayoutScript} */
export const LAYOUT_SCRIPT = {
  game: "Fuzz Dump",
  root: join(import.meta.dirname, ".."),
  check: checkFuzzDumpLayout,
  holds: `at each shape and turn: ${PHASER_CHECKED_AT}`,
};

if (import.meta.main) {
  process.exitCode = await runLayoutScript(LAYOUT_SCRIPT);
}
