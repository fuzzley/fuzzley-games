/**
 * What the scripts store for a page to take up: a game under way set up on
 * one of the design's boards, kept by the rules through
 * `src/testing/screenshot_api.ts`, as the game stores one.
 * `check-layout.mjs` checks the line under the board over one, and
 * `capture-screenshots.mjs` shows one.
 */
import { join } from "node:path";
import { loadGameExport, storedRun } from "@fz/dev/script";

/** @import { ScreenshotApi, ScriptSavedGame } from "../src/testing/script_api.ts" */

const ROOT = join(import.meta.dirname, "..");

/**
 * Describes a game under way as a page's storage keeps it: the key it is
 * kept under, the game, and the game as JSON, stamped with its version.
 *
 * @typedef {object} StoredGame
 * @property {string} key
 * @property {ScriptSavedGame} saved
 * @property {string} stored
 */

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

/**
 * Returns a game under way set up on one of the design's boards, by its
 * name, as a page's storage keeps it, stamped with the version the shell
 * keeps it under.
 *
 * @param {ScreenshotApi} api
 * @param {string} board
 * @returns {StoredGame}
 */
export function storedGame(api, board) {
  return { key: api.savedGameKey, ...storedRun(api, board) };
}
