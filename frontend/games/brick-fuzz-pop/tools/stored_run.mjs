/**
 * What `capture-screenshots.mjs` and `check-layout.mjs` share for seeding a
 * kept run: storage key (`SAVED_GAME_KEY`), the layout check's kept run
 * (`LAYOUT_RUN`), and the Vite loader for `src/testing/screenshot_api.ts`
 * (`loadScreenshotApi()`). Each script serializes its run with `storedRun()`
 * from `@fz/dev/script`.
 */
import { join } from "node:path";
import { loadGameExport } from "@fz/dev/script";

/** @import { ScreenshotApi, ScriptRun } from "../src/testing/script_api.ts" */

const ROOT = join(import.meta.dirname, "..");

/**
 * Where the game keeps the run under way: a copy of `SAVED_GAME_KEY` in
 * `src/app/play/saved_game.service.ts`, the shell's, which the scripts'
 * entries, fenced as the rules are, can't import.
 */
export const SAVED_GAME_KEY = "brick-fuzz-pop-game";

/**
 * The run the layout check's second pass takes up: begun on Hello, wall on
 * a field 11 deep, and a round played straight up, uncharged, which leaves
 * its wall on row 4, a row under any a level opens on.
 *
 * @type {ScriptRun}
 */
export const LAYOUT_RUN = { level: 1, depth: 11, shots: [[328, 0]] };

/**
 * Returns what the scripts take from the game's own code, `SCREENSHOT_API`
 * in `src/testing/screenshot_api.ts`, loaded through Vite.
 *
 * @returns {Promise<ScreenshotApi>}
 */
export function loadScreenshotApi() {
  return loadGameExport(
    ROOT,
    "src/testing/screenshot_api.ts",
    "SCREENSHOT_API",
  );
}
