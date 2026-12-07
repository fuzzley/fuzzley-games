/**
 * The runs the scripts hand a page to take up, kept by the rules through
 * `src/testing/screenshot_api.ts` and stored via `@fz/dev/script`'s
 * `storedRun()`: the one `capture-screenshots.mjs` shows and the one
 * `check-layout.mjs` checks the layout over.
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
export const SAVED_GAME_KEY = "rickashay-game";

/**
 * The run the layout check's second pass takes up: begun on First bounce,
 * on a field 11 deep, and a round played straight up, which leaves its
 * wall on row 4, a row under any a level opens on; its score raised to
 * five figures, the longest the check holds the bar's figures to beside
 * the game's name.
 *
 * @type {ScriptRun}
 */
export const LAYOUT_RUN = { level: 1, depth: 11, shots: [328], score: 12_345 };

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
