#!/usr/bin/env node
/**
 * Checks Fuzz Snooze's layout in a headless Chrome, which jsdom can't: the
 * build is served as `yarn preview` serves it and opened at each shape a
 * game is laid out for (`@fz/dev/layout`), and at the smallest phone, at
 * twice the pixels, and turned from upright to its side and back.
 *
 *   yarn build
 *   yarn check:layout
 *
 * At each shape the page must report no error and not scroll, and the
 * sky, as `@fz/dev/layout` inspects a board drawn with Phaser, must be drawn
 * on its canvas at the board's pixel ratio, 9 widths across and 14 down, in
 * the window, where the placeholder drew it, to the pixel, and inside the
 * focus ring. It prints what is wrong and fails, or says the layout holds.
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
 * The sky, as `@fz/dev/layout` inspects a board drawn with Phaser. No card
 * shows over it yet, so the focus ring, held on the board, stands in for one.
 *
 * @type {PhaserBoard}
 */
export const BOARD = {
  name: "sky",
  element: "app-board",
  drawnAt: "data-board",
  across: 9,
  down: 14,
  placeholder: ".sky",
  ring: ".ring",
  card: ".ring",
};

/**
 * Returns nothing wrong beyond what `@fz/dev/layout` finds of the sky, as
 * nothing lies over it or beside it yet. It runs in the page.
 *
 * @returns {string[]}
 */
export function inspectNothingMore() {
  return [];
}

/**
 * Checks Fuzz Snooze's layout: the sky at each shape and turn.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @param {(devtools: DevToolsConnection, check: LayoutCheck) => Promise<LayoutProblem[]>} [runCheck]
 * @returns {Promise<LayoutProblem[]>}
 */
export function checkFuzzSnoozeLayout(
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
  game: "Fuzz Snooze",
  root: join(import.meta.dirname, ".."),
  check: checkFuzzSnoozeLayout,
  holds: `at each shape and turn: ${PHASER_CHECKED_AT}`,
};

if (import.meta.main) {
  process.exitCode = await runLayoutScript(LAYOUT_SCRIPT);
}
