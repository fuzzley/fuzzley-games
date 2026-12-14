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
 * on its canvas at the board's pixel ratio, its squares 8 across and 16
 * down, in the window, where the placeholder drew it, to the pixel, and
 * inside the focus ring, its card on it. The empty tray asks nothing more.
 * It prints what is wrong and fails, or says the layout holds.
 */
import { join } from "node:path";
import {
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  checkPhaserLayout,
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
 * The board, as `@fz/dev/layout` inspects a board drawn with Phaser.
 *
 * @type {PhaserBoard}
 */
export const BOARD = {
  name: "board",
  element: "app-board",
  drawnAt: "data-board",
  across: 8,
  down: 16,
  placeholder: ".tray",
  ring: ".ring",
  card: ".card",
};

/**
 * Returns nothing wrong beyond what `@fz/dev/layout` finds of the board, as
 * the empty tray asks nothing more of its layout. It runs in the page.
 *
 * @returns {string[]}
 */
export function inspectNothingMore() {
  return [];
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
    inspect: inspectNothingMore,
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
