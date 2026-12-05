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
import { withPage } from "@fz/dev/chrome";
import { PHASER_CANVAS_SETTLED } from "@fz/dev/board-page";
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
import { PRESSED, takeUp } from "./check-layout.mjs";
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
 * How long each of the page's frames takes on the clock it runs on, in ms:
 * a whole number, so every frame's time is exact, and shorter than a 60th
 * of a second, which Phaser cuts a frame's time down to while the page is
 * out of focus.
 */
export const FRAME_MS = 16;

/**
 * How many of the page's frames run before it is held: a little under a
 * second on the scene's clock, well before the fuzzball's first blink, 4.2
 * s on, and its first glance aside, in the second while between blinks.
 */
export const FRAMES = 60;

/**
 * The clock of steady frames a page runs on: whether it has started, the
 * frames drawn since, the time `requestAnimationFrame` handed the last, and
 * the frame past which no callback runs.
 *
 * @typedef {object} SteadyClock
 * @property {boolean} started
 * @property {number} frame
 * @property {number} drawn
 * @property {number} heldAfter
 */

/**
 * Runs the page on a clock of steady frames, in the page before its own
 * scripts: each frame of `requestAnimationFrame` is handed a time a frame
 * on from the last, and `performance.now()` reads the frame's time, so
 * Phaser plays each frame for the same time however fast Chrome draws. It
 * keeps the clock as `steadyClock` on the window. Its time stands at 0
 * until it is `started`, however long the page takes to load, so the
 * scene's clock, which adds up its frames' times as Phaser smooths them
 * over the last 10, reads the same at each frame from then on every run,
 * though at first behind the clock's own, and with it the fuzzball's
 * breath and its blinks. Past its `heldAfter` no callback runs again, the
 * page left as that frame drew it. It is sent as its source, so it uses nothing from
 * this module.
 *
 * @param {number} frameMs
 */
export function steadyFrames(frameMs) {
  const nextFrame = window.requestAnimationFrame.bind(window);
  /** @type {SteadyClock} */
  const clock = {
    started: false,
    frame: 0,
    drawn: -1,
    heldAfter: Number.POSITIVE_INFINITY,
  };
  window.requestAnimationFrame = (callback) =>
    nextFrame((drawn) => {
      // Every callback of a frame is handed the same time.
      if (drawn !== clock.drawn) {
        clock.drawn = drawn;
        if (clock.started) clock.frame++;
      }
      if (clock.frame <= clock.heldAfter) callback(clock.frame * frameMs);
    });
  performance.now = () => clock.frame * frameMs;
  Reflect.set(window, "steadyClock", clock);
}

/**
 * Starts {@link steadyFrames}' clock, holds the page a number of frames on,
 * and returns whether it was held. It runs in the page, so it uses nothing
 * from this module.
 *
 * @param {number} frames
 * @returns {Promise<boolean>}
 */
export async function holdAfter(frames) {
  /** @type {SteadyClock} */
  const clock = Reflect.get(window, "steadyClock");
  clock.heldAfter = frames;
  clock.started = true;
  for (let i = 0; i < 400 && clock.frame <= clock.heldAfter; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  // Long enough for the shell to show what the frame held left it at.
  await new Promise((resolve) => setTimeout(resolve, 300));
  return clock.frame > clock.heldAfter;
}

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
  await page.beforeLoad(steadyFrames, FRAME_MS);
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
  if (!(await page.evaluate(holdAfter, FRAMES))) {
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
