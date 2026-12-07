/**
 * What the scripts share for taking up runs kept by the rules through
 * `src/testing/screenshot_api.ts`: the storage key, the Vite loader, and the
 * clearing run `check-layout.mjs` checks the Cleared card over.
 */
import { join } from "node:path";
import { loadGameExport, versionedJson } from "@fz/dev/script";

/** @import { RunBegun, ScreenshotApi } from "../src/testing/script_api.ts" */

const ROOT = join(import.meta.dirname, "..");

/**
 * Where the game keeps the run under way: a copy of `SAVED_GAME_KEY` in
 * `src/app/play/saved_game.service.ts`, the shell's, which the scripts'
 * entries, fenced as the rules are, can't import.
 */
export const SAVED_GAME_KEY = "asteroid-breaker-game";

/**
 * The run the layout check's Cleared card is checked over, as
 * `clearingRun()` keeps it: the last written wave, so the trophy shows, on
 * a field the page fits to its own as it takes the run up.
 *
 * @type {RunBegun}
 */
export const CLEARING_RUN = {
  wave: 30,
  speed: "normal",
  seed: 30,
  torus: { width: 72, height: 40 },
};

/**
 * Returns what the scripts take from the game's own code, `SCREENSHOT_API`
 * in `src/testing/screenshot_api.ts`, loaded through Vite.
 *
 * @returns {Promise<ScreenshotApi>}
 */
export function loadScreenshotApi() {
  return /** @type {Promise<ScreenshotApi>} */ (
    loadGameExport(ROOT, "src/testing/screenshot_api.ts", "SCREENSHOT_API")
  );
}

/**
 * Returns {@link CLEARING_RUN} kept by the rules as a page's storage holds
 * it, stamped with the version the shell keeps it under.
 *
 * @param {ScreenshotApi} api
 * @returns {string}
 */
export function storedClearingRun(api) {
  return versionedJson(api.savedGameVersion, api.clearingRun(CLEARING_RUN));
}
