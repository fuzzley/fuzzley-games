#!/usr/bin/env node
/**
 * Captures the screenshots the site shows of Fuzz Snooze from a running
 * server.
 *
 *   yarn dev
 *   yarn capture:screenshots
 *
 * Writes `preview.webp`, the whole page, and `thumb.webp`, the foot of the
 * sky, the rug and 5 widths over it, to
 * `public/docs/screenshots/fuzz-snooze/`. Both show a game in its 14th wave,
 * kept as the game keeps one and taken up paused on load, a best score with
 * it. Resume is pressed on its card and then X, as a player would, for a
 * jolt that runs up from you through 6 light sleepers low over you, and the
 * page is held 6 frames in, as it comes to the last of them. The page runs
 * on a clock of steady frames from before its own scripts, which stands
 * still until the sky has drawn, and its `Math.random` from a seed, so the
 * jolt stands at the same moment every time it is held. The palette is
 * Midnight blue, since the game is played at night.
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
import { loadScreenshotApi, storedBest, storedGame } from "./stored_game.mjs";

/** @import { Page } from "@fz/dev/chrome" */
/** @import { Missed, Region, ScreenshotScript, ScreenshotScriptIo, Shot, SteadyClock } from "@fz/dev/screenshots" */
/** @import { ScreenshotApi } from "../src/testing/script_api.ts" */

const ROOT = join(import.meta.dirname, "..");
const SCREENSHOT_DIR = siteImagesFolder(ROOT, "fuzz-snooze");

/** The dev server's port, as `vite.config.ts` gives it. */
const PORT = 9011;

/** The palette the screenshot is taken in. */
const THEME = "midnight";

/** The seed of the page's `Math.random`. */
const SEED = 7;

/**
 * How long the sky has to draw, in ms, timed in Node, since the page's own
 * clock stands still until the script starts it.
 */
const DRAW_TIMEOUT_MS = 20_000;

/** The sky, by its name, its element, and its element's attribute that says where the scene drew it on the canvas. */
const SKY = { name: "sky", element: "app-board", drawnAt: "data-board" };

/** The moment of the game shown, a full jolt under a chain of light sleepers. */
export const SHOWN_MOMENT = "jolt";

/** The best score shown, of a game that got further than the one shown. */
const BEST = 66_960;

/** The frame Jolt is pressed on: a few past Resume, for its card to go. */
const JOLT_AT = 5;

/**
 * How many of the page's frames the jolt runs before the page is held: it
 * has come to the last of its sleepers, and still shows all the way up from
 * you.
 */
const FRAMES_IN = 6;

/** How many widths up from its foot the thumb shows of the sky: the rug, and the whole flock low over it. */
export const THUMB_WIDTHS = 6;

/**
 * The page the thumb keeps over and under the sky's foot, in CSS px: little,
 * so the sky fills it from top to bottom.
 */
const THUMB_MARGIN = 8;

/**
 * What the page says once it is held: whether it took the game up paused,
 * whether its card was gone as Jolt was pressed, whether the page was held,
 * and the score it reads then.
 *
 * @typedef {object} HeldJolt
 * @property {boolean} paused
 * @property {boolean} resumed
 * @property {boolean} held
 * @property {string} score
 */

/**
 * Goes on with the game taken up, by its Paused card's Resume, as a player
 * would, starts `steadyFrames()`'s clock, presses X on the sky as a frame
 * begins a number of frames on, and holds the page a number of frames into
 * the jolt. It returns what the page says then. It runs in the page with
 * `clickResumeButton()`, `pressPhaserKey()` and `holdSteadyFrames()`, so it
 * uses nothing else of this module.
 *
 * @param {number} joltAt
 * @param {number} framesIn
 * @returns {Promise<HeldJolt>}
 */
export async function joltAndHold(joltAt, framesIn) {
  const board = document.querySelector("app-board");
  /** @type {SteadyClock} */
  const clock = Reflect.get(window, "steadyClock");
  const paused =
    board?.querySelector(".card .card-title")?.textContent.trim() === "Paused";
  let resumed = false;
  /**
   * Presses Jolt as a frame begins, before Phaser reads the keys in it, once
   * the frames before it have run and no card shows.
   *
   * @param {number} frame
   */
  const joltOn = (frame) => {
    if (frame < joltAt) {
      clock.onFrame = joltOn;
      return;
    }
    resumed = board !== null && !board.querySelector(".card");
    if (resumed) pressPhaserKey(board, { code: "KeyX", keyCode: 88 });
  };
  let held = false;
  if (paused && clickResumeButton()) {
    clock.onFrame = joltOn;
    held = await holdSteadyFrames(joltAt + framesIn);
  }
  const score = [...document.querySelectorAll("dt")].find(
    (term) => term.textContent.trim() === "Score",
  );
  return {
    paused,
    resumed,
    held,
    score: score?.nextElementSibling?.textContent.trim() ?? "",
  };
}

/**
 * Returns where the foot of the sky lies on the page, from a number of
 * widths up down to its edge, in CSS px.
 *
 * @param {Region} sky Where the whole sky lies.
 * @param {number} up
 * @param {number} across How many widths the sky is across.
 * @returns {Region}
 */
export function skyFoot({ left, top, width, height }, up, across) {
  const tall = (up * width) / across;
  return { left, top: top + height - tall, width, height: tall };
}

/**
 * Opens the game on a page of its own and returns the screenshot, or why it
 * could not be taken.
 *
 * @param {Page} page
 * @param {string} url
 * @param {ScreenshotApi} api
 * @returns {Promise<Shot | Missed>}
 */
async function capture(page, url, api) {
  const { key, saved, stored } = storedGame(api, SHOWN_MOMENT);
  await page.beforeLoad(steadyFrames, STEADY_FRAME_MS);
  await setUpPage(page, {
    theme: THEME,
    stored: { [key]: stored, ...storedBest(api, BEST) },
    seed: SEED,
  });
  await page.navigate(url);
  const drew = await Promise.race([
    settled(page, PHASER_CANVAS_SETTLED),
    delay(DRAW_TIMEOUT_MS, false, { ref: false }),
  ]);
  if (!drew) return { problem: "the sky did not draw" };
  const shown = await page.evaluateWith([readRect], describePhaserPage, SKY);
  if (shown.state !== "ready") return { problem: "the sky did not draw" };
  if (shown.board === null) return { problem: "the sky is missing" };
  if (shown.score !== api.formatPoints(saved.field.score)) {
    return {
      problem: `the game was not taken up: the score reads ${shown.score}`,
    };
  }
  const held = await page.evaluateWith(
    [clickResumeButton, pressPhaserKey, holdSteadyFrames],
    joltAndHold,
    JOLT_AT,
    FRAMES_IN,
  );
  if (!held.paused) return { problem: "the game was not taken up paused" };
  if (!held.resumed) {
    return {
      problem: `the Paused card outlasted ${String(JOLT_AT)} frames`,
    };
  }
  if (!held.held) {
    return {
      problem: `the page didn't draw ${String(JOLT_AT + FRAMES_IN)} frames`,
    };
  }
  if (held.score === shown.score) {
    return {
      problem: `the jolt woke no one: the score still reads ${held.score}`,
    };
  }
  return {
    png: await page.screenshot(),
    thumbRegion: thumbRegionAround(
      skyFoot(shown.board, THUMB_WIDTHS, api.skyWidth),
      SCREENSHOT_VIEWPORT,
      THUMB_MARGIN,
    ),
    says: `Took up a game in wave ${String(saved.field.wave)}, jolted the flock and held ${String(FRAMES_IN)} frames in, with a score of ${held.score}.`,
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
    game: "Fuzz Snooze",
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
 * Captures the screenshots a command line asks for, or prints its usage, and
 * returns the code to exit with: 0, 1 if nothing answers at the server or
 * the game couldn't be captured, or 2 for a command line it can't read,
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
