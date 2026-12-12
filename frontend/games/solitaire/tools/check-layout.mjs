#!/usr/bin/env node
/**
 * Checks the Solitaire Collection's layout in a headless Chrome, which jsdom
 * can't: the build is served as `yarn preview` serves it and opened at each
 * shape a game drawn with Phaser is checked at (`@fz/dev/layout`), and
 * turned from upright to its side and back, then on its side again with
 * the stock at the left, which stands the rail at the right.
 *
 *   yarn build
 *   yarn check:layout
 *
 * At each shape the page must report no error and not scroll, and keep the
 * game bar's controls in the window; the board's canvas must fill the
 * window, drawn at the window's pixel ratio; and the game bar must lie
 * within the insets the board is laid out inside, so it covers no card,
 * with the stock where it was put. It prints what is wrong and fails, or
 * says the layout holds.
 */
import { join } from "node:path";
import {
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  SHAPES,
  checkLayout,
  checkPhaserLayout,
  runLayoutScript,
  shapesAt,
  whenAllSettle,
} from "@fz/dev/layout";

/** @import { DevToolsConnection } from "@fz/dev/chrome" */
/** @import { LayoutCheck, LayoutProblem, LayoutScript, Shape } from "@fz/dev/layout" */

/**
 * Stores the setting that puts the stock at the left, in the shape
 * `PresentationSettingsService` keeps its settings in, which fills in the
 * rest. It runs in the page before its scripts, so it uses nothing from
 * this module.
 *
 * @returns {void}
 */
export function wantStockLeft() {
  localStorage.setItem(
    "fsolitaire-presentation",
    JSON.stringify({ version: 1, stockSide: "left" }),
  );
}

/**
 * Returns what is wrong with the board's canvas and the game bar over it.
 * It runs in the page, so it uses nothing from this module.
 *
 * @returns {string[]}
 */
export function inspectTable() {
  /** @type {string[]} */
  const problems = [];
  const canvas = /** @type {HTMLCanvasElement | null} */ (
    document.querySelector("fz-phaser-canvas canvas")
  );
  if (!canvas) return ["The board has no canvas."];
  const drawn = canvas.getBoundingClientRect();
  if (
    Math.abs(drawn.left) > 1 ||
    Math.abs(drawn.top) > 1 ||
    Math.abs(drawn.width - innerWidth) > 1 ||
    Math.abs(drawn.height - innerHeight) > 1
  ) {
    problems.push(
      `The board's canvas is ${Math.round(drawn.width)} × ${Math.round(drawn.height)} CSS px at ${Math.round(drawn.left)}, ${Math.round(drawn.top)}, not the window's ${innerWidth} × ${innerHeight}.`,
    );
  }
  const across = Math.round(drawn.width * devicePixelRatio);
  const down = Math.round(drawn.height * devicePixelRatio);
  if (
    Math.abs(canvas.width - across) > 1 ||
    Math.abs(canvas.height - down) > 1
  ) {
    problems.push(
      `The board's canvas is ${canvas.width} × ${canvas.height} px, not the ${across} × ${down} its ${Math.round(drawn.width)} × ${Math.round(drawn.height)} CSS px take at a pixel ratio of ${devicePixelRatio}.`,
    );
  }

  const host = document.querySelector("app-game-canvas");
  const bar = document.querySelector("fz-game-bar");
  if (!host || !bar) return [...problems, "The page has no board or no bar."];
  const style = getComputedStyle(host);
  /**
   * @param {string} side
   * @returns {number}
   */
  const inset = (side) =>
    parseFloat(style.getPropertyValue(`--fz-canvas-inset-${side}`)) || 0;
  const rect = bar.getBoundingClientRect();
  const clear =
    rect.bottom <= inset("top") + 1 ||
    rect.top >= innerHeight - inset("bottom") - 1 ||
    rect.right <= inset("left") + 1 ||
    rect.left >= innerWidth - inset("right") - 1;
  if (!clear) {
    problems.push(
      `The game bar lies over the board, outside the insets it is laid out inside (top ${inset("top")}, right ${inset("right")}, bottom ${inset("bottom")}, left ${inset("left")} CSS px).`,
    );
  }
  return problems;
}

/**
 * Returns what is wrong with the table with the stock at the left: what
 * {@link inspectTable} finds, and a stock the page doesn't put at the left,
 * as where the setting {@link wantStockLeft} stores is dropped. It runs in
 * the page, given `inspectTable()` as a helper, so it uses nothing else from
 * this module.
 *
 * @returns {string[]}
 */
export function inspectStockLeft() {
  const problems = inspectTable();
  return document.documentElement.dataset["stockSide"] === "left"
    ? problems
    : [
        ...problems,
        "The stock isn't at the left, so the setting stored for it was dropped.",
      ];
}

/**
 * The shapes the stock at the left is checked at: those of a phone on its
 * side, the only ones it moves the bar in, at twice the pixels as every
 * shape of a game drawn with Phaser is.
 *
 * @type {readonly Shape[]}
 */
export const STOCK_LEFT_SHAPES = shapesAt(
  2,
  SHAPES.filter((shape) => shape.name.endsWith("landscape")),
);

/**
 * Checks the layout at every shape and turn, then with the stock at the
 * left on a phone on its side, tagging those problems by shape name.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @param {(devtools: DevToolsConnection, check: LayoutCheck) => Promise<LayoutProblem[]>} [runCheck]
 * @param {(devtools: DevToolsConnection, check: LayoutCheck, shapes: readonly Shape[]) => Promise<LayoutProblem[]>} [runShapes]
 * @returns {Promise<LayoutProblem[]>}
 */
export async function checkSolitaireLayout(
  devtools,
  url,
  runCheck = checkPhaserLayout,
  runShapes = checkLayout,
) {
  /** @type {LayoutCheck} */
  const table = { url, ready: PHASER_CANVAS_READY, inspect: inspectTable };
  const [everywhere, stockLeft] = await whenAllSettle([
    runCheck(devtools, table),
    runShapes(
      devtools,
      {
        ...table,
        before: wantStockLeft,
        inspect: inspectStockLeft,
        helpers: [inspectTable],
      },
      STOCK_LEFT_SHAPES,
    ),
  ]);
  return [
    ...everywhere,
    ...stockLeft.map((found) => ({
      ...found,
      shape: `${found.shape}, with the stock at the left`,
    })),
  ];
}

/** @type {LayoutScript} */
export const LAYOUT_SCRIPT = {
  game: "the Solitaire Collection",
  root: join(import.meta.dirname, ".."),
  check: checkSolitaireLayout,
  holds: `at each shape and turn: ${PHASER_CHECKED_AT}; and with the stock at the left: ${STOCK_LEFT_SHAPES.map((shape) => shape.name).join(", ")}`,
};

if (import.meta.main) {
  process.exitCode = await runLayoutScript(LAYOUT_SCRIPT);
}
