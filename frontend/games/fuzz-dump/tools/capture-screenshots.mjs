#!/usr/bin/env node
/**
 * Captures the screenshots the site shows of Fuzz Dump from a running
 * server.
 *
 *   yarn dev
 *   yarn capture:screenshots
 *
 * Writes `preview.webp`, the whole page, and `thumb.webp`, the foot of the
 * board, its 6 rows up from the floor, the floor and its rails, to
 * `public/docs/screenshots/fuzz-dump/`. Both show the design's board
 * "four-rows", kept as the game keeps one and taken up paused on load.
 * Resume is pressed on its card, as a player would, and once the count
 * back into play has run out, its stick of 4 is dropped by Space into the
 * gap, which fills 4 rows. The page is held 10 frames into the drop, as
 * static runs along them and their points show over them. It runs on a
 * clock of steady frames from before its own scripts, which stands still
 * until the board has drawn, and its `Math.random` from a seed, so the
 * drop stands at the same moment every time it is held. The palette is
 * Casino night: Fuzz Dump's neighbours in the Originals row, Fuzz Flux and
 * Liana's House of Loom, wear Midnight blue, as Brick Fuzz Pop beside it
 * in the Arcade row does.
 */
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { withPage } from "@fz/dev/chrome";
import {
  PHASER_CANVAS_SETTLED,
  describePhaserPage,
  readRect,
} from "@fz/dev/board-page";
import {
  SCREENSHOT_VIEWPORT,
  STEADY_FRAME_MS,
  clickResumeButton,
  holdSteadyFrames,
  keepShot,
  pressPhaserKey,
  runScreenshotScript,
  settled,
  setUpPage,
  siteImagesFolder,
  steadyFrames,
  thumbRegionAround,
} from "@fz/dev/screenshots";
import { CONSOLE } from "@fz/dev/script";
import { loadScreenshotApi, storedGame } from "./stored_game.mjs";

/** @import { Page } from "@fz/dev/chrome" */
/** @import { Missed, Region, ScreenshotScript, ScreenshotScriptIo, Shot, SteadyClock } from "@fz/dev/screenshots" */
/** @import { ScreenshotApi } from "../src/testing/script_api.ts" */

const ROOT = join(import.meta.dirname, "..");
const SCREENSHOT_DIR = siteImagesFolder(ROOT, "fuzz-dump");

/** The dev server's port, as `vite.config.ts` gives it. */
const PORT = 9010;

/** The palette the screenshot is taken in. */
const THEME = "casino";

/** The seed of the page's `Math.random`. */
const SEED = 7;

/**
 * How long the board has to draw, in ms, timed in Node, since the page's
 * own clock stands still until the script starts it.
 */
const DRAW_TIMEOUT_MS = 20_000;

/** The board, by its name, its element, and its element's attribute that says where the scene drew it on the canvas. */
const BOARD = { name: "board", element: "app-board", drawnAt: "data-board" };

/** The design's board shown, whose stick of 4 fills 4 rows as it is dropped. */
export const SHOWN_BOARD = "four-rows";

/**
 * The frame the clump is dropped on: past the count back into play, 3
 * numbers of 600 ms, 38 frames each, as the count carries no frame's time
 * past a number into the next, so 114 frames.
 */
const DROP_AT = 130;

/** How many of the page's frames the drop plays before the page is held: static runs along the rows it filled, and their points show. */
const FRAMES_IN = 10;

/** How many rows the drop fills. */
const ROWS_FILLED = 4;

/**
 * How many rows up from the floor the thumb shows: the 4 the drop fills,
 * and the 2 of the pile over them.
 */
const THUMB_ROWS = 6;

/**
 * The page the thumb keeps over and under the board's foot, in CSS px:
 * little, so the board fills it from top to bottom.
 */
const THUMB_MARGIN = 8;

/**
 * What the page says once it is held: whether it took the game up paused,
 * whether the count was done as the clump was dropped, whether the page
 * was held, and the figures the bar reads then.
 *
 * @typedef {object} HeldDrop
 * @property {boolean} paused
 * @property {boolean} counted
 * @property {boolean} held
 * @property {string} score
 * @property {string} rows
 */

/**
 * Goes on with the game taken up, by its Paused card's Resume, as a player
 * would, starts `steadyFrames()`'s clock, drops the clump by Space on the
 * board as a frame begins a number of frames on, once the count back into
 * play is done, and holds the page a number of frames into the drop. It
 * returns what the page says then. It runs in the page with
 * `clickResumeButton()`, `pressPhaserKey()` and `holdSteadyFrames()`, so it
 * uses nothing else of this module.
 *
 * @param {number} dropAt
 * @param {number} framesIn
 * @returns {Promise<HeldDrop>}
 */
export async function dropAndHold(dropAt, framesIn) {
  const board = document.querySelector("app-board");
  /** @type {SteadyClock} */
  const clock = Reflect.get(window, "steadyClock");
  /**
   * Returns what the bar reads for a figure, by its name.
   *
   * @param {string} name
   * @returns {string}
   */
  const figure = (name) =>
    [...document.querySelectorAll("dt")]
      .find((term) => term.textContent.trim() === name)
      ?.nextElementSibling?.textContent.trim() ?? "";
  const paused =
    board?.querySelector(".card .card-title")?.textContent.trim() === "Paused";
  let counted = false;
  /**
   * Drops the clump as a frame begins, before Phaser reads the keys in
   * it, once the frames before the drop have run and no card shows.
   *
   * @param {number} frame
   */
  const dropOn = (frame) => {
    if (frame < dropAt) {
      clock.onFrame = dropOn;
      return;
    }
    counted = board !== null && !board.querySelector(".card");
    if (board && counted) {
      pressPhaserKey(board, { code: "Space", keyCode: 32 });
    }
  };
  let held = false;
  if (paused && clickResumeButton()) {
    clock.onFrame = dropOn;
    held = await holdSteadyFrames(dropAt + framesIn);
  }
  return {
    paused,
    counted,
    held,
    score: figure("Score"),
    rows: figure("Rows"),
  };
}

/**
 * Returns where the foot of the board lies on the page, in CSS px: rail to
 * rail, from a number of rows up from the floor down to the floor's foot,
 * as the board says where it and its squares lie on the canvas; none
 * without a canvas, or where the board doesn't say. It runs in the page,
 * sent with `readRect()`.
 *
 * @param {number} rows
 * @param {number} columns How many squares the tray has across.
 * @returns {Region | null}
 */
export function boardFootOnPage(rows, columns) {
  const element = document.querySelector("app-board");
  const canvas = document
    .querySelector("fz-phaser-canvas canvas")
    ?.getBoundingClientRect();
  const board = readRect(element?.getAttribute("data-board") ?? null);
  const squares = readRect(element?.getAttribute("data-squares") ?? null);
  if (!canvas || !board || !squares) return null;
  const top = squares.y + squares.height - (rows * squares.width) / columns;
  return {
    left: canvas.left + board.x,
    top: canvas.top + top,
    width: board.width,
    height: board.y + board.height - top,
  };
}

/**
 * Opens the game on a page of its own and returns the screenshot, or why
 * it could not be taken.
 *
 * @param {Page} page
 * @param {string} url
 * @param {ScreenshotApi} api
 * @returns {Promise<Shot | Missed>}
 */
async function capture(page, url, api) {
  const { key, saved, stored } = storedGame(api, SHOWN_BOARD);
  await page.beforeLoad(steadyFrames, STEADY_FRAME_MS);
  await setUpPage(page, {
    theme: THEME,
    stored: { [key]: stored },
    seed: SEED,
  });
  await page.navigate(url);
  const drew = await Promise.race([
    settled(page, PHASER_CANVAS_SETTLED),
    delay(DRAW_TIMEOUT_MS, false, { ref: false }),
  ]);
  if (!drew) return { problem: "the board did not draw" };
  const shown = await page.evaluateWith([readRect], describePhaserPage, BOARD);
  if (shown.state !== "ready") return { problem: "the board did not draw" };
  if (shown.board === null) return { problem: "the board is missing" };
  if (shown.score !== api.formatPoints(saved.score)) {
    return {
      problem: `the game was not taken up: the score reads ${shown.score}`,
    };
  }
  const foot = await page.evaluateWith(
    [readRect],
    boardFootOnPage,
    THUMB_ROWS,
    api.columns,
  );
  if (foot === null) {
    return { problem: "the board doesn't say where its foot lies" };
  }
  const held = await page.evaluateWith(
    [clickResumeButton, pressPhaserKey, holdSteadyFrames],
    dropAndHold,
    DROP_AT,
    FRAMES_IN,
  );
  if (!held.paused) return { problem: "the game was not taken up paused" };
  if (!held.counted) {
    return {
      problem: `the count back into play outlasted ${String(DROP_AT)} frames`,
    };
  }
  if (!held.held) {
    return {
      problem: `the page didn't draw ${String(DROP_AT + FRAMES_IN)} frames`,
    };
  }
  if (held.rows !== api.formatPoints(saved.rows + ROWS_FILLED)) {
    return {
      problem: `the drop didn't fill ${String(ROWS_FILLED)} rows: the bar reads ${held.rows}`,
    };
  }
  return {
    png: await page.screenshot(),
    thumbRegion: thumbRegionAround(foot, SCREENSHOT_VIEWPORT, THUMB_MARGIN),
    says: `Took up the design's board "${SHOWN_BOARD}", dropped its clump and held ${String(FRAMES_IN)} frames into the ${String(ROWS_FILLED)} rows it filled.`,
  };
}

/**
 * Returns the script, which loads what it takes from the game with `load`.
 *
 * @param {() => Promise<ScreenshotApi>} load
 * @returns {ScreenshotScript}
 */
function scriptLoading(load) {
  return {
    game: "Fuzz Dump",
    root: ROOT,
    port: PORT,
    capture: async (devtools, { url, force }, printer) => {
      const api = await load();
      const shot = await withPage(devtools, SCREENSHOT_VIEWPORT, (page) =>
        capture(page, url, api),
      );
      return keepShot(shot, SCREENSHOT_DIR, printer, { force });
    },
  };
}

/**
 * Captures the screenshots a command line asks for, or prints its usage,
 * and returns the code to exit with: 0, 1 if nothing answers at the server
 * or the game couldn't be captured, or 2 for a command line it can't read,
 * before Chrome starts.
 *
 * @param {readonly string[]} args
 * @param {ScreenshotScriptIo<ScreenshotApi>} [io]
 * @returns {Promise<number>}
 */
export function run(
  args,
  {
    load = loadScreenshotApi,
    answers,
    print = CONSOLE.print,
    printError = CONSOLE.printError,
  } = {},
) {
  return runScreenshotScript(scriptLoading(load), {
    args,
    answers,
    print,
    printError,
  });
}

if (import.meta.main) process.exitCode = await run(process.argv.slice(2));
