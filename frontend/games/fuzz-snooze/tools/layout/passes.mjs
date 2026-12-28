// The passes of the layout check: how each has a page stand, and how it is
// checked there.

import {
  PHASER_CANVAS_READY,
  SHAPES,
  SMALLEST,
  checkLayout,
  checkPhaserLayout,
  dispatchPhaserKey,
  namedLayoutProblems,
  whenAllSettle,
} from "@fz/dev/layout";
import { versionedJson } from "@fz/dev/script";
import { loadScreenshotApi, storedBest, storedGame } from "../stored_game.mjs";
import { bringTo } from "./bring_to.mjs";
import { INSPECT_HELPERS, inspectPage } from "./inspect_page.mjs";

/** @import { DevToolsConnection, Page } from "@fz/dev/chrome" */
/** @import { LayoutCheck, LayoutProblem, PhaserBoard } from "@fz/dev/layout" */
/** @import { ScreenshotApi, ScriptMoment } from "../../src/testing/script_api.ts" */
/** @import { Press } from "./bring_to.mjs" */
/** @import { Most, Stand } from "./inspect_page.mjs" */

/**
 * Where the game keeps its settings, and the version it keeps them under: a
 * copy of `SETTINGS` in `src/app/settings/settings.service.ts`, which brings
 * in Angular, so neither a script nor its spec can load it. A page that
 * drops what is kept here slides by Drag, which the check then finds.
 */
export const SETTINGS = { key: "fuzz-snooze-settings", version: 1 };

/**
 * The figures of a game far longer than most, which the readouts must have
 * room for: a bot that plays well ends on wave 26, with 55,530 points.
 */
export const LONG_GAME = { score: 999_990, wave: 99 };

/**
 * The sky, as `@fz/dev/layout` inspects a board drawn with Phaser, under a
 * card.
 *
 * @type {PhaserBoard}
 */
export const BOARD = {
  name: "sky",
  element: "app-board",
  drawnAt: "data-board",
  across: 9,
  down: 14,
  placeholder: ".sky",
  ring: ".ring",
  card: "app-board-card .card",
};

/**
 * The sky under no card: the focus ring, held on the sky, stands in for one.
 *
 * @type {PhaserBoard}
 */
export const BARE_BOARD = { ...BOARD, card: ".ring" };

/**
 * Describes a pass of the check.
 *
 * @typedef {object} Pass
 * @property {string} name What the problems it finds call it.
 * @property {boolean} best Whether a best score is kept, for the readouts to
 *   show.
 * @property {ScriptMoment | null} game The moment of the game under way that
 *   is kept, for the page to take up, or null for none.
 * @property {readonly Press[]} presses What brings the page to how it is to
 *   stand, in order.
 * @property {string} ready What the page matches once it stands so.
 * @property {(page: Page) => Promise<void>} [act] What a player does there
 *   that leaves it standing so.
 * @property {Stand} stand
 */

/**
 * Presses Escape, as a player may on the card of an ended game, which only
 * its buttons close. The key is the browser's own, as a page's events close
 * nothing, and one the page can't refuse, as no player has touched it: the
 * browser itself closes any dialog the key may close.
 *
 * @param {Page} page
 * @returns {Promise<void>}
 */
async function pressEscape(page) {
  const key = { key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 };
  for (const type of ["rawKeyDown", "keyUp"]) {
    await page.send("Input.dispatchKeyEvent", { type, ...key });
  }
}

/**
 * The passes, which between them slide in each way by touch, and show each
 * card over the sky, the line saying the most it does as a game begins, and
 * both dialogs a player reads.
 *
 * @type {readonly Pass[]}
 */
export const PASSES = [
  {
    name: "Drag, as it opens",
    best: false,
    game: null,
    presses: [],
    ready: PHASER_CANVAS_READY,
    stand: { way: "drag", card: "Fuzz Snooze", line: null, dialog: null },
  },
  {
    name: "Tap, before the first move",
    best: true,
    game: null,
    presses: ["Play"],
    ready: "app-line p",
    stand: {
      way: "tap",
      card: null,
      line: "Press ← or → to start.",
      dialog: null,
    },
  },
  {
    name: "Buttons, a game taken up",
    best: true,
    game: "landing",
    presses: [],
    ready: PHASER_CANVAS_READY,
    stand: { way: "buttons", card: "Paused", line: null, dialog: null },
  },
  {
    name: "a game over",
    best: true,
    game: "landing",
    presses: ["Resume", "Space"],
    ready: "fz-result-dialog dialog[open]",
    act: pressEscape,
    stand: {
      way: "drag",
      card: null,
      line: null,
      dialog: { title: "Game over", scrolls: false },
    },
  },
  {
    name: "How to play",
    best: false,
    game: null,
    presses: ["How to play"],
    ready: "fz-help-dialog dialog[open]",
    stand: {
      way: "tap",
      card: "Fuzz Snooze",
      line: null,
      dialog: { title: "How to play", scrolls: true },
    },
  },
];

/**
 * Where a dialog is checked, which lies over the whole page: a turn moves it
 * no further than another shape does, and the sky under it is checked
 * without it.
 */
const DIALOG_AT = [...SHAPES, SMALLEST];

/**
 * Returns what a page's storage holds for a pass: the way it slides by touch,
 * but for Drag, which a new player slides by, and a best score and a game
 * under way, where the pass has them.
 *
 * @param {ScreenshotApi} api
 * @param {Pass} pass
 * @returns {Readonly<Record<string, string>>}
 */
export function storedFor(api, { best, game, stand: { way } }) {
  const { key, version } = SETTINGS;
  const kept = game === null ? null : storedGame(api, game);
  return {
    ...(way === "drag" ? {} : { [key]: versionedJson(version, { way }) }),
    ...(best ? storedBest(api, LONG_GAME.score) : {}),
    ...(kept === null ? {} : { [kept.key]: kept.stored }),
  };
}

/**
 * Returns the most a pass's page ever shows: the figures of a very long game,
 * its best score among them where the pass has one, and what the line says
 * as each wave comes.
 *
 * @param {ScreenshotApi} api
 * @param {Pass} pass
 * @returns {Most}
 */
export function mostOf({ formatPoints, waveLines }, { best }) {
  const score = formatPoints(LONG_GAME.score);
  const wave = String(LONG_GAME.wave);
  return {
    figures: best ? [score, wave, score] : [score, wave],
    lines: waveLines,
  };
}

/**
 * Returns the check of a pass, of the sky too where no dialog lies over it.
 *
 * @param {string} url
 * @param {ScreenshotApi} api
 * @param {Pass} pass
 * @returns {LayoutCheck<Parameters<typeof bringTo>>}
 */
export function checkOf(url, api, pass) {
  const { presses, ready, act, stand } = pass;
  return {
    url,
    ready,
    ...(act ? { act } : {}),
    ...(stand.dialog === null
      ? { board: stand.card === null ? BARE_BOARD : BOARD }
      : {}),
    inspect: inspectPage,
    helpers: INSPECT_HELPERS,
    before: {
      run: bringTo,
      args: [
        storedFor(api, pass),
        { stand, most: mostOf(api, pass) },
        presses,
        PHASER_CANVAS_READY,
      ],
      helpers: [dispatchPhaserKey],
    },
  };
}

/**
 * Checks the layout in every pass, one beside the others, at each shape and
 * turn, or, for a dialog, at each shape, and returns what is wrong, each
 * shape named for its pass.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @param {object} [io]
 * @param {() => Promise<ScreenshotApi>} [io.load]
 * @param {typeof checkPhaserLayout} [io.checkShapesAndTurns]
 * @param {typeof checkLayout} [io.checkShapes]
 * @returns {Promise<LayoutProblem[]>}
 */
export async function checkEach(
  devtools,
  url,
  {
    load = loadScreenshotApi,
    checkShapesAndTurns = checkPhaserLayout,
    checkShapes = checkLayout,
  } = {},
) {
  const api = await load();
  const found = await whenAllSettle(
    PASSES.map(async (pass) => {
      const check = checkOf(url, api, pass);
      const problems =
        pass.stand.dialog === null
          ? await checkShapesAndTurns(devtools, check)
          : await checkShapes(devtools, check, DIALOG_AT);
      return namedLayoutProblems(problems, pass.name);
    }),
  );
  return found.flat();
}
