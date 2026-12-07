#!/usr/bin/env node
/**
 * Checks Snake's layout in a headless Chrome, which jsdom can't: the build
 * is served as `yarn preview` serves it and opened at each shape a game is
 * laid out for (`@fz/dev/layout`), and at the smallest phone, at twice the
 * pixels, and turned from upright to its side and back, once as a mouse
 * finds it and once with the on-screen arrows.
 *
 *   yarn build
 *   yarn check:layout
 *
 * At each shape the page must report no error and not scroll; the board, as
 * `@fz/dev/layout` inspects one drawn with Phaser, must be drawn on its
 * canvas at the board's pixel ratio, square, in the window, where the
 * placeholder drew it, to the pixel, and inside the focus ring, its card on
 * it; its squares must be at least 16 CSS px (12 on the smallest phone with
 * the arrows); and the arrows must lie in the window, clear of the board. It
 * prints what is wrong and fails, or says the layout holds.
 */
import { join } from "node:path";
import {
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  checkPhaserLayout,
  runLayoutScript,
  whenAllSettle,
} from "@fz/dev/layout";

/** @import { DevToolsConnection } from "@fz/dev/chrome" */
/**
 * @import {
 *   BoardBox,
 *   LayoutCheck,
 *   LayoutProblem,
 *   LayoutScript,
 *   PhaserBoard,
 * } from "@fz/dev/layout"
 */

/**
 * Stores settings that show the on-screen arrows with a mouse too. It runs
 * in the page before its scripts, so it uses nothing from this module.
 *
 * @returns {void}
 */
export function wantArrows() {
  localStorage.setItem(
    "snake-settings",
    JSON.stringify({
      version: 1,
      speed: "normal",
      movement: "glide",
      arrows: "always",
      sound: true,
    }),
  );
}

/**
 * The board, as `@fz/dev/layout` inspects a board drawn with Phaser.
 *
 * @type {PhaserBoard}
 */
export const BOARD = {
  name: "board",
  element: "app-board",
  drawnAt: "data-board",
  across: 17,
  down: 17,
  placeholder: ".squares",
  ring: ".ring",
  card: ".card",
};

/**
 * Returns what is wrong with the board's squares and the arrows, given where
 * the board lies. It runs in the page, so it uses nothing from this module.
 *
 * @param {BoardBox} [box]
 * @returns {string[]}
 */
export function inspectSquaresAndArrows(box) {
  /** @type {string[]} */
  const problems = [];
  // Under 360 CSS px wide, the arrows under the board leave it no more.
  const smallest =
    innerWidth < 360 && document.querySelector(".arrow") ? 12 : 16;
  if (box && box.unit < smallest) {
    problems.push(
      `The board's squares are ${box.unit} CSS px, under ${smallest}.`,
    );
  }
  for (const arrow of document.querySelectorAll(".arrow")) {
    const rect = arrow.getBoundingClientRect();
    const name = arrow.getAttribute("aria-label");
    if (
      rect.left < 0 ||
      rect.top < 0 ||
      rect.right > innerWidth + 1 ||
      rect.bottom > innerHeight + 1
    ) {
      problems.push(`The ${name} arrow runs out of the window.`);
    }
    if (
      box &&
      rect.right > box.left &&
      rect.left < box.left + box.width &&
      rect.bottom > box.top &&
      rect.top < box.top + box.height
    ) {
      problems.push(`The ${name} arrow lies over the board.`);
    }
  }
  return problems;
}

/**
 * Checks Snake's layout with and without the on-screen arrows, tagging
 * problems found with the arrows by shape name.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @param {(devtools: DevToolsConnection, check: LayoutCheck) => Promise<LayoutProblem[]>} [runCheck]
 * @returns {Promise<LayoutProblem[]>}
 */
export async function checkSnakeLayout(
  devtools,
  url,
  runCheck = checkPhaserLayout,
) {
  const bare = {
    url,
    ready: PHASER_CANVAS_READY,
    board: BOARD,
    inspect: inspectSquaresAndArrows,
  };
  const arrowed = { ...bare, before: wantArrows };
  const [withoutArrows, withArrows] = await whenAllSettle([
    runCheck(devtools, bare),
    runCheck(devtools, arrowed),
  ]);
  return [
    ...withoutArrows,
    ...withArrows.map((found) => ({
      ...found,
      shape: `${found.shape}, with the arrows`,
    })),
  ];
}

/** @type {LayoutScript} */
export const LAYOUT_SCRIPT = {
  game: "Snake",
  root: join(import.meta.dirname, ".."),
  check: checkSnakeLayout,
  holds: `at each shape and turn, with and without the arrows: ${PHASER_CHECKED_AT}`,
};

if (import.meta.main) {
  process.exitCode = await runLayoutScript(LAYOUT_SCRIPT);
}
