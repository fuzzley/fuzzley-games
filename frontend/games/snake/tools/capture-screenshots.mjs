#!/usr/bin/env node
/**
 * Captures the screenshots the site shows of Snake from a running server.
 *
 *   yarn dev
 *   yarn capture:screenshots
 *
 * Writes `preview.webp`, the whole page, and `thumb.webp`, the board, to
 * `public/docs/screenshots/snake/`. Both show the same run, kept as the game
 * keeps one and taken up paused on load: at Normal, twelve apples in, the
 * snake bending across the upper half of the board, clear of the card that
 * says the run is paused, toward the apple. The palette is Casino night,
 * dark as the other arcade games' are in the catalog, and Brick Breaker
 * beside it takes the other dark one.
 */
import { join } from "node:path";
import { withPage } from "@fz/dev/chrome";
import { storedEntries } from "@fz/dev/script";
import {
  SCREENSHOT_VIEWPORT,
  keepShot,
  runScreenshotScript,
  setUpPage,
  siteImagesFolder,
  takenUpBoard,
  thumbRegionAround,
} from "@fz/dev/screenshots";

/** @import { DevToolsConnection, Page, Viewport } from "@fz/dev/chrome" */
/** @import { Printer } from "@fz/dev/script" */
/**
 * @import {
 *   KeepShotOptions,
 *   Missed,
 *   ScreenshotRequest,
 *   ScreenshotScript,
 *   Shot,
 * } from "@fz/dev/screenshots"
 */

/**
 * Says how {@link captureScreenshots} opens a page and writes its images,
 * for a spec to stand in for Chrome and the disk.
 *
 * @typedef {object} CaptureIo
 * @property {(devtools: DevToolsConnection, viewport: Viewport, use: (page: Page) => Promise<Shot | Missed>) => Promise<Shot | Missed>} [openPage]
 * @property {string} [dir]
 * @property {KeepShotOptions["write"]} [write]
 */

const ROOT = join(import.meta.dirname, "..");
const SCREENSHOT_DIR = siteImagesFolder(ROOT, "snake");

/** The palette the screenshot is taken in. */
export const THEME = "casino";

/** Where the game keeps the run under way. */
export const SAVED_GAME_KEY = "snake-game";

/** Where the game keeps the stats, which set the best score shown. */
export const STATS_KEY = "snake-stats";

/**
 * The board, by its name, its element, and its element's attribute that says
 * where the scene drew it on the canvas.
 */
export const BOARD = {
  name: "board",
  element: "app-board",
  drawnAt: "data-board",
};

/**
 * The run shown, as the game keeps one: the snake from head to tail, three
 * squares and one for each apple eaten, heading right.
 */
export const RUN = {
  version: 1,
  snake: [
    [10, 7],
    [9, 7],
    [8, 7],
    [8, 6],
    [8, 5],
    [8, 4],
    [7, 4],
    [6, 4],
    [5, 4],
    [4, 4],
    [3, 4],
    [3, 5],
    [3, 6],
    [3, 7],
    [3, 8],
  ],
  heading: "right",
  turns: [],
  apple: [13, 5],
  seed: 7,
  eaten: 12,
  speed: "normal",
  steps: 164,
};

/** The stats kept beside it, for a best score above the run's. */
export const STATS = {
  version: 1,
  slow: { runs: 3, best: 9, longest: 12 },
  normal: { runs: 14, best: 21, longest: 24 },
  fast: { runs: 2, best: 6, longest: 9 },
};

/**
 * Opens the run on a page of its own and returns the screenshot, or why it
 * could not be taken.
 *
 * @param {Page} page
 * @param {string} url
 * @returns {Promise<Shot | Missed>}
 */
export async function capture(page, url) {
  await setUpPage(page, {
    theme: THEME,
    stored: storedEntries({
      [SAVED_GAME_KEY]: RUN,
      [STATS_KEY]: STATS,
    }),
  });
  await page.navigate(url);
  const score = String(RUN.eaten);
  const board = await takenUpBoard(page, BOARD, score);
  if ("problem" in board) return board;
  return {
    png: await page.screenshot(),
    thumbRegion: thumbRegionAround(board, SCREENSHOT_VIEWPORT),
    says: `Took up the run, paused with a score of ${score}.`,
  };
}

/**
 * Captures and keeps Snake's site screenshots from a running server.
 *
 * @param {DevToolsConnection} devtools
 * @param {Pick<ScreenshotRequest, "url" | "force">} request
 * @param {Printer} printer
 * @param {CaptureIo} [io]
 * @returns {Promise<number>}
 */
export async function captureScreenshots(
  devtools,
  { url, force },
  printer,
  { openPage = withPage, dir = SCREENSHOT_DIR, write } = {},
) {
  return keepShot(
    await openPage(devtools, SCREENSHOT_VIEWPORT, (page) => capture(page, url)),
    dir,
    printer,
    { force, ...(write === undefined ? {} : { write }) },
  );
}

/** @type {ScreenshotScript} */
export const SCRIPT = {
  game: "Snake",
  root: ROOT,
  port: 9003,
  capture: captureScreenshots,
};

if (import.meta.main) {
  process.exitCode = await runScreenshotScript(SCRIPT);
}
