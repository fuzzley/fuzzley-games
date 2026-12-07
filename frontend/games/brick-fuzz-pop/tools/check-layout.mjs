#!/usr/bin/env node
/**
 * Checks Brick Fuzz Pop's layout in a headless Chrome, which jsdom can't: the
 * build is served as `yarn preview` serves it and opened at each shape a
 * game is laid out for (`@fz/dev/layout`), and at the smallest phone, at
 * twice the pixels, and turned from upright to its side and back.
 *
 *   yarn build
 *   yarn check:layout
 *
 * Delegates the shared wall-game board, bar title, Coming next panel, field
 * geometry, and wall-row checks to `@fz/dev/wall-layout` (`wallLayoutCheck()`,
 * `wallPassBefore()`, `namedLayoutProblems()`), running two passes: first as
 * a level waits for its first shot, then over a kept run taken up paused.
 * It prints what is wrong and fails, or says the layout holds.
 */
import { join } from "node:path";
import {
  PHASER_CHECKED_AT,
  checkPhaserLayout,
  runLayoutScript,
  whenAllSettle,
} from "@fz/dev/layout";
import { storedRun } from "@fz/dev/script";
import {
  namedLayoutProblems,
  wallLayoutCheck,
  wallPassBefore,
} from "@fz/dev/wall-layout";
import {
  LAYOUT_RUN,
  SAVED_GAME_KEY,
  loadScreenshotApi,
} from "./stored_run.mjs";

/** @import { DevToolsConnection } from "@fz/dev/chrome" */
/** @import { LayoutProblem } from "@fz/dev/layout" */
/** @import { ScreenshotApi } from "../src/testing/script_api.ts" */

const ROOT = join(import.meta.dirname, "..");

/**
 * Returns what runs in the page before its own scripts for the kept-run pass:
 * seeds {@link SAVED_GAME_KEY} with {@link LAYOUT_RUN} and sets
 * `window.keptWallRow` to the row its wall stands on.
 *
 * @param {ScreenshotApi} api
 * @returns {ReturnType<typeof wallPassBefore>}
 */
export function keepingRun(api) {
  const { saved, stored } = storedRun(api, LAYOUT_RUN);
  if (!saved.start) throw new Error("The run kept has no round played.");
  return wallPassBefore({
    stored: { [SAVED_GAME_KEY]: stored },
    wallRow: saved.start.lowestRow,
  });
}

/**
 * Checks the layout at each shape and turn as a level waits for its first
 * shot, and beside them again over a run kept, taken up paused, and returns
 * what is wrong, the second pass's shapes named for it. It keeps the run
 * first, so a run that can't be kept fails the check before Chrome opens a
 * page.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @param {{
 *   load?: () => Promise<ScreenshotApi>,
 *   check?: typeof checkPhaserLayout,
 * }} [io]
 * @returns {Promise<LayoutProblem[]>}
 */
export async function checkBoth(
  devtools,
  url,
  { load = loadScreenshotApi, check = checkPhaserLayout } = {},
) {
  const keeping = keepingRun(await load());
  const layout = wallLayoutCheck(url);
  const [waiting, takenUp] = await whenAllSettle([
    check(devtools, { ...layout, before: wallPassBefore({ wallRow: null }) }),
    check(devtools, { ...layout, before: keeping }),
  ]);
  return [...waiting, ...namedLayoutProblems(takenUp, "a run taken up")];
}

if (import.meta.main) {
  process.exitCode = await runLayoutScript({
    game: "Brick Fuzz Pop",
    root: ROOT,
    check: checkBoth,
    holds: `at each shape and turn, as a level waits for its first shot and over a run taken up: ${PHASER_CHECKED_AT}`,
  });
}
