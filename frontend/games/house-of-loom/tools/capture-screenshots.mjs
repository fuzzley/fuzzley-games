#!/usr/bin/env node
/**
 * Captures the screenshots the site shows of Liana's House of Loom from a
 * running server.
 *
 *   yarn dev
 *   yarn capture:screenshots
 *
 * Writes `preview.webp`, the whole page, and `thumb.webp`, the stage, to
 * `public/docs/screenshots/house-of-loom/`. Both show a request in play
 * (`BEACH_DAY`, in `stored_game.mjs`), the game kept as the game keeps one
 * and taken up on load, the page pressing its way from Liana's welcome as
 * a player would: the design's request 2, "Beach day", as its
 * request-phone-dark mock has it but on the beach, its 3 wishes granted,
 * with the hats' shelf open. The page runs on a clock of steady frames
 * from before its own scripts, which stands still until the stage has
 * drawn, and is held a number of frames on, its eyes open between blinks;
 * and its `Math.random` runs from a seed, so the fuzzball stands at the
 * same breath every time. The palette is Midnight blue, the design's own
 * dark one, which its mocks are drawn in.
 */
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { PHASER_CANVAS_SETTLED } from "@fz/dev/board-page";
import { withPage } from "@fz/dev/chrome";
import {
  STEADY_FRAME_MS,
  holdSteadyFrames,
  steadyFrames,
} from "@fz/dev/page-helpers";
import {
  SCREENSHOT_VIEWPORT,
  keepShot,
  runScreenshotScript,
  settled,
  setUpPage,
  siteImagesFolder,
  thumbRegionAround,
} from "@fz/dev/screenshots";
import { CONSOLE } from "@fz/dev/script";
import { PRESSED, takeUp } from "./layout/take_up.mjs";
import { BEACH_DAY, loadKeptGame, storedGame } from "./stored_game.mjs";

/** @import { Page } from "@fz/dev/chrome" */
/** @import { Missed, Region, ScreenshotScript, ScreenshotScriptIo, Shot } from "@fz/dev/screenshots" */
/** @import { KeptGame, StoredGame } from "./stored_game.mjs" */

const ROOT = join(import.meta.dirname, "..");
const SCREENSHOT_DIR = siteImagesFolder(ROOT, "house-of-loom");

/** The dev server's port, as `vite.config.ts` gives it. */
const PORT = 9009;

/** The palette the screenshot is taken in. */
const THEME = "midnight";

/** The seed of the page's `Math.random`. */
const SEED = 9;

/** The tab whose shelf the game kept open, by its word. */
const SHELF = "Hats";

/**
 * How long the stage has to draw, in ms, timed in Node, since the page's
 * own clock stands still until the script starts it.
 */
const DRAW_TIMEOUT_MS = 20_000;

/**
 * How many of the page's frames run before it is held: a little under a
 * second on the scene's clock, well before the fuzzball's first blink, 4.2
 * s on, and its first glance aside, in the second while between blinks.
 */
export const FRAMES = 60;

/**
 * What the page shows once its stage has drawn: what its
 * `<fz-phaser-canvas>` says of the scene, such as "ready", the tab whose
 * shelf is open, by its word, and where the stage lies, in CSS px, or
 * null where its well is missing.
 *
 * @typedef {object} ShownStage
 * @property {string} state
 * @property {string} shelf
 * @property {Region | null} stage
 */

/**
 * Returns what the page shows, once 800 ms have passed, long enough for
 * the placeholder's fade. It runs in the page, so it uses nothing from this
 * module.
 *
 * @returns {Promise<ShownStage>}
 */
export async function describeStage() {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const well = document
    .querySelector("app-stage .well")
    ?.getBoundingClientRect();
  return {
    state:
      document.querySelector("fz-phaser-canvas")?.getAttribute("data-state") ??
      "",
    shelf:
      document
        .querySelector('app-shelves .tab[aria-selected="true"]')
        ?.textContent.trim() ?? "",
    stage: well
      ? {
          left: well.left,
          top: well.top,
          width: well.width,
          height: well.height,
        }
      : null,
  };
}

/**
 * Lets go of the focus the page's presses leave, whose ring a player's taps
 * would not show. Runs in the page.
 *
 * @returns {void}
 */
function letGoOfFocus() {
  const focused = document.activeElement;
  if (focused instanceof HTMLElement) focused.blur();
}

/**
 * Opens the request in play on a page of its own, the page pressing its
 * way to it from Liana's welcome, and returns the screenshot, or why it
 * could not be taken.
 *
 * @param {Page} page
 * @param {string} url
 * @param {Record<string, string>} stored What storage keeps of the game, by key.
 * @returns {Promise<Shot | Missed>}
 */
async function capture(page, url, stored) {
  await page.beforeLoad(steadyFrames, STEADY_FRAME_MS);
  await setUpPage(page, { theme: THEME, stored, seed: SEED });
  await page.beforeLoad(
    takeUp,
    {},
    { tab: SHELF, swatches: false },
    BEACH_DAY.presses,
  );
  await page.navigate(url);
  const drew = await Promise.race([
    settled(page, `${PRESSED} ${PHASER_CANVAS_SETTLED}`),
    delay(DRAW_TIMEOUT_MS, false, { ref: false }),
  ]);
  if (!drew) return { problem: "the stage did not draw" };
  const shown = await page.evaluate(describeStage);
  if (shown.state !== "ready") return { problem: "the stage did not draw" };
  if (shown.shelf !== SHELF) {
    return { problem: `the game was not taken up: ${shown.shelf} is open` };
  }
  if (shown.stage === null) return { problem: "the stage is missing" };
  await page.evaluate(letGoOfFocus);
  if (!(await page.evaluate(holdSteadyFrames, FRAMES))) {
    return { problem: `the page didn't draw ${String(FRAMES)} frames` };
  }
  return {
    png: await page.screenshot(),
    thumbRegion: thumbRegionAround(shown.stage, SCREENSHOT_VIEWPORT),
    says: `Took up Beach day in play on the ${SHELF} shelf and held it ${String(FRAMES)} frames on.`,
  };
}

/**
 * Returns the script, which loads what it takes from the game with `load`.
 *
 * @param {() => Promise<(kept: KeptGame) => StoredGame>} load
 * @returns {ScreenshotScript}
 */
function scriptLoading(load) {
  return {
    game: "Liana's House of Loom",
    root: ROOT,
    port: PORT,
    capture: async (devtools, { url, force }, printer) => {
      const stored = storedGame(await load(), BEACH_DAY);
      const shot = await withPage(devtools, SCREENSHOT_VIEWPORT, (page) =>
        capture(page, url, stored),
      );
      return keepShot(shot, SCREENSHOT_DIR, printer, { force });
    },
  };
}

/**
 * Captures the screenshots a command line asks for, or prints its usage,
 * and returns the code to exit with: 0, 1 if nothing answers at the server
 * or the request couldn't be captured, or 2 for a command line it can't
 * read, before Chrome starts.
 *
 * @param {readonly string[]} args
 * @param {ScreenshotScriptIo<(kept: KeptGame) => StoredGame>} [io]
 * @returns {Promise<number>}
 */
export function run(
  args,
  {
    load = loadKeptGame,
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
