#!/usr/bin/env node
/**
 * Checks Rickashay's layout in a headless Chrome, which jsdom can't: the
 * build is served as `yarn preview` serves it and opened at each shape a
 * game is laid out for (`@fz/dev/layout`), and at the smallest phone, at
 * twice the pixels, and turned from upright to its side and back.
 *
 *   yarn build
 *   yarn check:layout
 *
 * Delegates wall-field geometry, Coming next, and bar-title inspections to
 * `@fz/dev/wall-layout` (`wallLayoutCheck()`, `inspectWallField()`), running
 * four passes: as a level waits for its first shot and over a run kept
 * paused (`LAYOUT_RUN`), each with Release with a button off and on, holding
 * the bar's `release-by-button` state to the settings seeded for the pass.
 *
 * It prints what is wrong and fails, or says the layout holds.
 */
import { join } from "node:path";
import {
  PHASER_CHECKED_AT,
  checkPhaserLayout,
  runLayoutScript,
  whenAllSettle,
} from "@fz/dev/layout";
import { storedRun, versionedJson } from "@fz/dev/script";
import {
  inspectWallField,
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
/** @import { BeforeLoad, BoardBox, LayoutProblem, LayoutScript, LayoutScriptOptions } from "@fz/dev/layout" */
/** @import { keepWallState } from "@fz/dev/wall-layout" */
/** @import { ScreenshotApi } from "../src/testing/script_api.ts" */

const ROOT = join(import.meta.dirname, "..");

/**
 * The settings the check's other passes keep, Release with a button on,
 * which adds Release to the bar and steps its link home down: under
 * `SETTINGS_KEY` (`rickashay-settings`, at `SETTINGS_VERSION` 1, in
 * `src/app/settings/settings.service.ts`), every other setting its default.
 */
const RELEASE_BY_BUTTON = {
  "rickashay-settings": versionedJson(1, { releaseByButton: true }),
};

/**
 * Returns what is wrong with Rickashay's bar title, Coming next panel,
 * wall field, wall row, and Release-with-a-button bar state. Runs in the
 * page alongside `@fz/dev/wall-layout`'s helpers (`wallLayoutCheck()`).
 *
 * @param {BoardBox} [field]
 * @returns {string[]}
 */
export function inspectField(field) {
  const problems = inspectWallField(field);
  // The settings the check kept, read back from the bar, so a pass with
  // Release with a button on can't check the bar without it, as it would
  // where the shell dropped settings kept at a version it no longer reads.
  const keptRelease = Reflect.get(window, "keptReleaseByButton");
  const bar = document.querySelector("app-bar");
  if (
    typeof keptRelease === "boolean" &&
    bar &&
    bar.classList.contains("release-by-button") !== keptRelease
  ) {
    problems.push(
      keptRelease
        ? "The bar doesn't have Release with a button on, as the check kept it."
        : "The bar has Release with a button on, which the check didn't keep.",
    );
  }
  return problems;
}

/**
 * Returns the `BeforeLoad` setup for a level waiting for its first shot,
 * with Release with a button off or on.
 *
 * @param {boolean} [releaseByButton]
 * @returns {BeforeLoad<Parameters<typeof keepWallState>>}
 */
export function keepingNone(releaseByButton = false) {
  return wallPassBefore({
    stored: releaseByButton ? RELEASE_BY_BUTTON : {},
    wallRow: null,
    flags: { keptReleaseByButton: releaseByButton },
  });
}

/**
 * Returns the `BeforeLoad` setup for {@link LAYOUT_RUN} taken up paused,
 * with Release with a button off or on.
 *
 * @param {ScreenshotApi} api
 * @param {boolean} [releaseByButton]
 * @returns {BeforeLoad<Parameters<typeof keepWallState>>}
 */
export function keepingRun(api, releaseByButton = false) {
  const { saved, stored } = storedRun(api, LAYOUT_RUN);
  if (!saved.start) throw new Error("The run kept has no round played.");
  return wallPassBefore({
    stored: releaseByButton
      ? { [SAVED_GAME_KEY]: stored, ...RELEASE_BY_BUTTON }
      : { [SAVED_GAME_KEY]: stored },
    wallRow: saved.start.lowestRow,
    flags: { keptReleaseByButton: releaseByButton },
  });
}

/**
 * Checks the layout at each shape and turn as a level waits for its first
 * shot, and beside them again over a run kept, taken up paused, each with
 * Release with a button off and on, and returns what is wrong, each pass
 * but the first's shapes named for it. It keeps the run first, so a run
 * that can't be kept fails the check before Chrome opens a page.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @returns {Promise<LayoutProblem[]>}
 */
async function checkBoth(devtools, url) {
  const api = await loadScreenshotApi();
  const keeping = keepingRun(api, false);
  const keepingWithRelease = keepingRun(api, true);
  const check = wallLayoutCheck(url, { inspect: inspectField });
  const [waiting, takenUp, waitingWithRelease, takenUpWithRelease] =
    await whenAllSettle([
      checkPhaserLayout(devtools, { ...check, before: keepingNone(false) }),
      checkPhaserLayout(devtools, { ...check, before: keeping }),
      checkPhaserLayout(devtools, { ...check, before: keepingNone(true) }),
      checkPhaserLayout(devtools, { ...check, before: keepingWithRelease }),
    ]);
  return [
    ...waiting,
    ...namedLayoutProblems(takenUp, "a run taken up"),
    ...namedLayoutProblems(waitingWithRelease, "Release with a button on"),
    ...namedLayoutProblems(
      takenUpWithRelease,
      "a run taken up, Release with a button on",
    ),
  ];
}

/**
 * What checks the layout: the field and its panels' places at each shape
 * and turn, as a level waits for its first shot and over a run taken up,
 * with Release with a button off and on.
 *
 * @type {LayoutScript}
 */
const LAYOUT_SCRIPT = {
  game: "Rickaashay",
  root: ROOT,
  check: checkBoth,
  holds: `at each shape and turn, as a level waits for its first shot and over a run taken up, with Release with a button off and on: ${PHASER_CHECKED_AT}`,
};

/**
 * Checks the layout of the build in `dist/` as a command line asks, or
 * prints its usage, and returns the code to exit with: 0 where it holds, 1
 * where it doesn't, or 2 for a command line it can't read, before Chrome
 * starts. It throws where it can't check at all, as for no build.
 *
 * @param {readonly string[]} args
 * @param {Omit<LayoutScriptOptions, "args">} [options] What runs Chrome and
 *   where it prints, where a spec stands in for them.
 * @returns {Promise<number>}
 */
export function checkLayout(args, options = {}) {
  return runLayoutScript(LAYOUT_SCRIPT, { ...options, args });
}

if (import.meta.main) {
  process.exitCode = await checkLayout(process.argv.slice(2));
}
