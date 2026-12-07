#!/usr/bin/env node
/**
 * Checks Minesweeper's layout in a headless Chrome, which jsdom can't: the
 * build is served as `yarn preview` serves it and opened at each shape a game
 * is laid out for (`@fz/dev/layout`), plus a Hard field on each upright phone
 * shape where the board turns on end.
 *
 *   yarn build
 *   yarn check:layout
 *
 * At each shape the page must report no error and not scroll, the stage must
 * lie whole in the window and clear of the game bar, the board must match its
 * expected rows and columns (30 × 16 for Hard on an upright phone) with
 * equal-sized square cells of at least 22 CSS px (24 CSS px pitch), and the
 * board must lie inside the stage wherever minimum-size squares fit or scroll
 * inside the stage otherwise.
 */
import { join } from "node:path";
import {
  SHAPES,
  checkLayout as checkShapes,
  runLayoutScript,
  whenAllSettle,
} from "@fz/dev/layout";

/** @import { LayoutCheck, LayoutProblem, LayoutScript, LayoutScriptOptions, Shape } from "@fz/dev/layout" */

/**
 * Settings as the game keeps them: where, and as storage keeps them.
 *
 * @typedef {{key: string, stored: string}} KeptSettings
 */

const ROOT = join(import.meta.dirname, "..");

/**
 * The upright phone shapes where a wide Hard field (16 × 30) turns on end to
 * stand 30 rows tall by 16 columns wide.
 *
 * @type {readonly Shape[]}
 */
export const PORTRAIT_SHAPES = SHAPES.filter(
  ({ viewport }) => viewport.height > viewport.width,
);

/**
 * The settings the Hard-field pass keeps: where the game keeps them (a copy of
 * `SETTINGS_KEY` in `src/app/settings/settings.service.ts`, at
 * `SETTINGS_VERSION` there) and Hard difficulty, every other setting its
 * default.
 *
 * @type {KeptSettings}
 */
export const HARD_SETTINGS = {
  key: "minesweeper-settings",
  stored: JSON.stringify({ version: 1, difficulty: "hard" }),
};

/**
 * Prepares the page before its own scripts: keeps the settings handed, if any,
 * and records the expected difficulty for {@link inspectBoard} to check. It is
 * sent as its source, so it uses nothing from this module.
 *
 * @param {string | null} difficulty
 * @param {KeptSettings | null} settings
 * @returns {void}
 */
export function preparePage(difficulty, settings) {
  if (settings) localStorage.setItem(settings.key, settings.stored);
  Reflect.set(window, "keptDifficulty", difficulty);
}

/**
 * Returns what is wrong with the stage, bar title and minefield: the stage
 * must lie in the window and clear of the game bar; the visible title must not
 * be cut short; the board must hold the expected rows and columns (with Hard
 * turned on end on an upright screen); every square must be square, one size,
 * and at least 22 CSS px (a 24 CSS px pitch); and along each axis the board
 * must lie inside the stage when minimum-size squares fit, or else the stage
 * must scroll. It runs in the page, so it uses nothing from this module.
 *
 * @returns {string[]}
 */
export function inspectBoard() {
  /** @type {string[]} */
  const problems = [];
  /**
   * Returns whether two lengths are the same, to within a pixel's rounding.
   *
   * @param {number} a
   * @param {number} b
   * @returns {boolean}
   */
  const same = (a, b) => Math.abs(a - b) <= 1;
  /**
   * Returns whether a CSS overflow value lets the stage scroll.
   *
   * @param {string} overflow
   * @returns {boolean}
   */
  const scrolls = (overflow) => overflow === "auto" || overflow === "scroll";

  const title = document.querySelector("fz-game-bar .title");
  if (
    title &&
    !title.classList.contains("fz-visually-hidden") &&
    title.scrollWidth > title.clientWidth
  ) {
    problems.push(
      `The bar cuts the game's name short: ${title.clientWidth} of its ${title.scrollWidth} CSS px show.`,
    );
  }

  const stage = document.querySelector("main.stage");
  const bar = document.querySelector("fz-game-bar");
  const board = document.querySelector('[role="grid"]');
  if (!stage || !bar || !(board instanceof HTMLElement)) {
    return [...problems, "The stage, the bar or the board is missing."];
  }

  const stageBox = stage.getBoundingClientRect();
  const barBox = bar.getBoundingClientRect();
  if (
    stageBox.left < -0.5 ||
    stageBox.top < -0.5 ||
    stageBox.right > innerWidth + 0.5 ||
    stageBox.bottom > innerHeight + 0.5
  ) {
    problems.push("The stage runs out of the window.");
  }
  if (
    stageBox.left < barBox.right - 0.5 &&
    barBox.left < stageBox.right - 0.5 &&
    stageBox.top < barBox.bottom - 0.5 &&
    barBox.top < stageBox.bottom - 0.5
  ) {
    problems.push("The stage overlaps the game bar.");
  }
  if (barBox.width <= 0 || barBox.height <= 0) {
    problems.push("The game bar has no size.");
  } else {
    const horizontalBar = barBox.width >= barBox.height;
    const expectedStageWidth = horizontalBar
      ? innerWidth
      : innerWidth - barBox.width;
    const expectedStageHeight = horizontalBar
      ? innerHeight - barBox.height
      : innerHeight;
    if (
      stageBox.width < expectedStageWidth - 1 ||
      stageBox.height < expectedStageHeight - 1
    ) {
      problems.push(
        `The stage is ${stageBox.width}px by ${stageBox.height}px, smaller than the ${expectedStageWidth}px by ${expectedStageHeight}px the bar leaves.`,
      );
    }
  }

  /** @type {unknown} */
  const keptDifficulty = Reflect.get(window, "keptDifficulty");
  const upright = innerHeight > innerWidth;
  const expectedRows = keptDifficulty === "hard" ? (upright ? 30 : 16) : 16;
  const expectedCols = keptDifficulty === "hard" ? (upright ? 16 : 30) : 16;
  const rows = Number(board.style.getPropertyValue("--rows"));
  const cols = Number(board.style.getPropertyValue("--cols"));
  if (rows !== expectedRows || cols !== expectedCols) {
    problems.push(
      `The board is ${String(rows)} rows by ${String(cols)} columns, not ${String(expectedRows)} by ${String(expectedCols)}.`,
    );
  }

  const side = board.getBoundingClientRect();
  if (expectedRows === expectedCols && !same(side.width, side.height)) {
    problems.push(
      `The board is ${side.width}px by ${side.height}px, not square.`,
    );
  } else if (expectedRows > expectedCols && side.height <= side.width) {
    problems.push(
      `The turned board is ${side.width}px wide by ${side.height}px tall, not taller than wide.`,
    );
  } else if (expectedCols > expectedRows && side.width <= side.height) {
    problems.push(
      `The wide board is ${side.width}px wide by ${side.height}px tall, not wider than tall.`,
    );
  }

  const squares = [...board.querySelectorAll('[role="gridcell"]')].map(
    (square) => square.getBoundingClientRect(),
  );
  const expectedSquares = expectedRows * expectedCols;
  const [first] = squares;
  if (squares.length !== expectedSquares || !first) {
    problems.push(
      `The board has ${squares.length} squares, not ${expectedSquares}.`,
    );
  } else {
    if (!same(first.width, first.height)) {
      problems.push(
        `A square is ${first.width}px by ${first.height}px, not square.`,
      );
    }
    if (
      squares.some(
        ({ width, height }) =>
          !same(width, first.width) || !same(height, first.height),
      )
    ) {
      problems.push("The board's squares aren't all one size.");
    }
    // `board.component.scss` keeps `--pitch` >= 24px with `--gap: 2px`, so
    // each square is at least 22 CSS px across and down.
    const leastCell = 22;
    if (first.width < leastCell - 0.5 || first.height < leastCell - 0.5) {
      problems.push(
        `A square is ${first.width}px by ${first.height}px, under ${leastCell}px.`,
      );
    }
  }

  // A freshly loaded stage starts scrolled to 0, 0, so the board's start edges
  // must never sit in unreachable negative scroll space even when the far
  // edges scroll.
  if (side.left < stageBox.left - 1) {
    problems.push("The board is clipped on the left of the stage.");
  }
  if (side.top < stageBox.top - 1) {
    problems.push("The board is clipped on the top of the stage.");
  }

  // With `--pitch` >= 24px, `--gap: 2px` and `--pad: 4px`, a board needs at
  // least `n * 24 + 6` CSS px along an axis of `n` squares.
  const minWidth = expectedCols * 24 + 6;
  const minHeight = expectedRows * 24 + 6;
  const stageStyle = getComputedStyle(stage);
  if (minWidth <= stageBox.width + 1) {
    if (side.right > stageBox.right + 1) {
      problems.push("The board runs horizontally out of the stage.");
    }
  } else if (!scrolls(stageStyle.overflowX)) {
    problems.push(
      "The board is wider than the stage, and the stage does not scroll horizontally.",
    );
  }
  if (minHeight <= stageBox.height + 1) {
    if (side.bottom > stageBox.bottom + 1) {
      problems.push("The board runs vertically out of the stage.");
    }
  } else if (!scrolls(stageStyle.overflowY)) {
    problems.push(
      "The board is taller than the stage, and the stage does not scroll vertically.",
    );
  }

  return problems;
}

/**
 * Checks Minesweeper at every shared shape (default Medium) and with a Hard
 * field on each upright phone shape, returning all problems found.
 *
 * @param {string} url
 * @param {(check: LayoutCheck<Parameters<typeof preparePage>>, shapes: readonly Shape[]) => Promise<LayoutProblem[]>} runShapes
 * @returns {Promise<LayoutProblem[]>}
 */
export async function checkMinesweeperLayout(url, runShapes) {
  const ready = '[role="gridcell"]';
  const [medium, hard] = await whenAllSettle([
    runShapes(
      {
        url,
        ready,
        inspect: inspectBoard,
        before: { run: preparePage, args: [null, null] },
      },
      SHAPES,
    ),
    runShapes(
      {
        url,
        ready,
        inspect: inspectBoard,
        before: { run: preparePage, args: ["hard", HARD_SETTINGS] },
      },
      PORTRAIT_SHAPES,
    ),
  ]);
  return [
    ...medium,
    ...hard.map(({ shape, problem }) => ({
      shape: `${shape}, Hard`,
      problem,
    })),
  ];
}

/** @type {LayoutScript} */
const LAYOUT_SCRIPT = {
  game: "Minesweeper",
  root: ROOT,
  check: (devtools, url) =>
    checkMinesweeperLayout(url, (check, shapes) =>
      checkShapes(devtools, check, shapes),
    ),
  holds:
    `at each shape (${SHAPES.map((shape) => shape.name).join(", ")}) ` +
    `and Hard on upright phone (${PORTRAIT_SHAPES.map((shape) => shape.name).join(", ")})`,
};

/**
 * Checks the layout of the build in `dist/` as a command line asks, or prints
 * its usage, and returns the code to exit with: 0 where it holds, 1 where it
 * doesn't, or 2 for a command line it can't read, before Chrome starts.
 *
 * @param {readonly string[]} args
 * @param {Omit<LayoutScriptOptions, "args">} [options]
 * @returns {Promise<number>}
 */
export function checkLayout(args, options = {}) {
  return runLayoutScript(LAYOUT_SCRIPT, { ...options, args });
}

if (import.meta.main) {
  process.exitCode = await checkLayout(process.argv.slice(2));
}
