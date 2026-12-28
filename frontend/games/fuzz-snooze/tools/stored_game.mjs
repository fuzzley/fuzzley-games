/**
 * What the scripts store for a page to take up: a game under way at a moment
 * they name, kept by the rules through `src/testing/screenshot_api.ts`, as the
 * game stores one, and a best score.
 */
import { join } from "node:path";
import { loadGameExport, storedRun, versionedJson } from "@fz/dev/script";

/** @import { ScreenshotApi, ScriptMoment, ScriptSavedGame } from "../src/testing/script_api.ts" */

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
 * Returns a game under way at a moment as a page's storage keeps it, stamped
 * with the version the shell keeps it under.
 *
 * @param {ScreenshotApi} api
 * @param {ScriptMoment} moment
 * @returns {StoredGame}
 */
export function storedGame(api, moment) {
  return { key: api.savedGameKey, ...storedRun(api, moment) };
}

/**
 * Returns the records as a page's storage keeps them, by their key: one
 * game played, at Normal, with a score as its best.
 *
 * @param {ScreenshotApi} api
 * @param {number} best
 * @returns {Readonly<Record<string, string>>}
 */
export function storedBest(api, best) {
  const records = { normal: { best, played: 1 } };
  return { [api.recordsKey]: versionedJson(api.recordsVersion, records) };
}
