#!/usr/bin/env node
/**
 * Checks Fuzz Dump's layout in a headless Chrome, which jsdom can't: the
 * build is served as `yarn preview` serves it and opened at each shape a
 * game is laid out for (`@fz/dev/layout`), and at the smallest phone, at
 * twice the pixels, and turned from upright to its side and back, in each
 * way to play by touch: Swipe, as a new player plays, and Tap a column and
 * Buttons, kept as Settings keeps them.
 *
 *   yarn build
 *   yarn check:layout
 *
 * At each shape the page must report no error and not scroll, and the
 * board, as `@fz/dev/layout` inspects one drawn with Phaser, must be drawn
 * on its canvas at the board's pixel ratio, `--across` squares by `--down`
 * with its rails and floor, in the window, where the placeholder drew it,
 * to the pixel, and inside the focus ring. The card the game opens with
 * must have its middle over the board and lie inside the room around the
 * board that its cards show in, which a card takes, as the house's do,
 * since the board alone is too narrow for one on a small phone. The page
 * must play by the way to play by touch the check kept. Its sky and tray
 * (`data-squares`) must be 8 squares across and 16 down, inside the board
 * and the canvas, each square at least the floor `leastSquare()` gives the
 * window and the way to play by touch; Pocket, Shake and each touch button
 * at least 56 CSS px tall and in the window; and Waiting shown once, inside
 * the bar, or under the board, or beside it where the controls stand
 * beside it.
 *
 * Beside those pages, it opens the game at each shape again, at twice the
 * pixels, played by Buttons, which leave the board the least room, over the
 * game the design's board "new-shapes" sets up, kept as the game keeps one:
 * each page takes it up, goes on with it and drops its clump, which fills
 * the 10th row, so the line under the board says "Level 2, new shapes", the
 * longest it says. The line must lie in the window, under the board, with
 * nothing over it, and the rest hold as above. It prints what is wrong and
 * fails, or says the layout holds.
 */
import { join } from "node:path";
import {
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  SHAPES,
  SMALLEST,
  checkLayout,
  checkPhaserLayout,
  clickResumeButton,
  pressPhaserKey,
  readRect,
  runLayoutScript,
  shapesAt,
  whenAllSettle,
} from "@fz/dev/layout";
import { loadScreenshotApi, storedGame } from "./stored_game.mjs";

/** @import { DevToolsConnection } from "@fz/dev/chrome" */
/**
 * @import {
 *   BeforeLoad,
 *   BoardBox,
 *   LayoutCheck,
 *   LayoutProblem,
 *   LayoutScript,
 *   PhaserBoard,
 * } from "@fz/dev/layout"
 */
/** @import { ScreenshotApi } from "../src/testing/script_api.ts" */

/**
 * Every way to play by touch, as Settings keeps it: a swipe, a tap on a
 * column, or the touch buttons: a copy of the shell's `TOUCH_WAYS`, as
 * {@link SETTINGS} is, which the spec holds to the shell's names of them.
 */
export const TOUCH_WAYS = /** @type {const} */ (["swipe", "tap", "buttons"]);

/** @typedef {(typeof TOUCH_WAYS)[number]} TouchWay */

/**
 * The board, as `@fz/dev/layout` inspects a board drawn with Phaser: the
 * whole board, its rails and floor beside and under its squares, and as
 * many squares across and down as the board writes. That inspection holds
 * a card to the board alone, so the focus ring, held on the board, stands
 * in for one there, and {@link inspectPage} holds the game's cards to the
 * room around the board, which they take.
 *
 * @type {PhaserBoard}
 */
export const BOARD = {
  name: "board",
  element: "app-board",
  drawnAt: "data-board",
  across: "--across",
  down: "--down",
  placeholder: ".tray",
  ring: ".ring",
  card: ".ring",
};

/**
 * Where the game keeps its settings, and the version it keeps them under:
 * a copy of `SETTINGS` in `src/app/settings/settings.service.ts`, the
 * shell's, which brings in Angular, so neither a script nor its spec can
 * load it. The shell drops settings kept under another version, and reads
 * a setting not kept as its default.
 */
export const SETTINGS = { key: "fuzz-dump-settings", version: 1 };

/**
 * The ways to play by touch the check opens each shape in, by how Settings
 * keeps each, and the name Settings shows it by: a copy of the shell's
 * `TOUCH_NAMES`, which the spec holds to it.
 *
 * @type {Readonly<Record<TouchWay, string>>}
 */
export const TOUCH_NAMES = {
  swipe: "Swipe",
  tap: "Tap a column",
  buttons: "Buttons",
};

/**
 * Returns the settings that play by a way to play by touch, as storage
 * keeps them, or null for Swipe, which a new player plays by, so the page
 * keeps none.
 *
 * @param {TouchWay} touch
 * @returns {string | null}
 */
export function settingsOf(touch) {
  return touch === "swipe"
    ? null
    : JSON.stringify({ version: SETTINGS.version, touch });
}

/**
 * Returns the least a square of the sky and the tray may be, in CSS px, in
 * a window of a width and a height, played by a way to play by touch. It
 * is the design's 26 where the window holds a board of such squares, as a
 * roomy window and a phone held upright do. Elsewhere it is the largest
 * whole pixel the board keeps there, at twice the pixels, as the check
 * opens it, whatever the crowd waiting: where the controls stand under the
 * board, a crowd in Waiting's 2 rows takes room from it, as Tap a column's
 * and Buttons' row of touch buttons do. It runs in the page, so it uses
 * nothing from this module.
 *
 * @param {number} width
 * @param {number} height
 * @param {TouchWay} touch
 * @returns {number}
 */
export function leastSquare(width, height, touch) {
  /** @type {Readonly<Record<string, Readonly<Record<TouchWay, number>>>>} */
  const floors = {
    // A phone on its side, the controls beside the board.
    "844 390": { swipe: 21, tap: 21, buttons: 21 },
    // A small phone upright, in its browser's bars.
    "375 553": { swipe: 18, tap: 14, buttons: 14 },
    // A small phone on its side, the controls beside the board.
    "568 320": { swipe: 16, tap: 16, buttons: 16 },
    // The smallest phone upright.
    "320 480": { swipe: 14, tap: 10, buttons: 10 },
  };
  return floors[`${String(width)} ${String(height)}`]?.[touch] ?? 26;
}

/**
 * Returns what is wrong with the page beside what `@fz/dev/layout` finds
 * of the board, given where the board lies: the page playing by another way
 * to play by touch than the check kept; the sky and the tray not saying
 * where they lie (`data-squares`), not 8 squares across and 16 down, off
 * the board or the canvas, or of squares under the floor `leastSquare()`
 * gives; Pocket or Shake missing, or it or a touch button under 56 CSS px
 * tall or out of the window; Waiting shown other than once, or neither in
 * the bar nor under the board or beside it; the card missing as the game
 * opens, its middle off the board, or out of the room around the board;
 * and the line under the board, where it shows, not the words the check
 * kept for it, out of the window, over the board or under anything. It
 * runs in the page, so it uses nothing from this module, and reads the
 * rectangles with `readRect()`, which is sent with it, and the floor with
 * `leastSquare()`, sent as a helper.
 *
 * @param {BoardBox} [box]
 * @returns {string[]}
 */
export function inspectPage(box) {
  const across = 8;
  const down = 16;
  const tallest = 56;
  /** @type {string[]} */
  const problems = [];

  /**
   * Returns whether a rectangle lies in the window, to half a pixel.
   *
   * @param {DOMRect} at
   * @returns {boolean}
   */
  const inWindow = (at) =>
    at.left >= -0.5 &&
    at.top >= -0.5 &&
    at.right <= innerWidth + 0.5 &&
    at.bottom <= innerHeight + 0.5;

  /**
   * Returns whether a rectangle lies inside another, to half a pixel.
   *
   * @param {DOMRect} inner
   * @param {DOMRect} outer
   * @returns {boolean}
   */
  const inside = (inner, outer) =>
    inner.left >= outer.left - 0.5 &&
    inner.top >= outer.top - 0.5 &&
    inner.right <= outer.right + 0.5 &&
    inner.bottom <= outer.bottom + 0.5;

  /**
   * Returns what a screen reader calls an element: its label, or its words.
   *
   * @param {Element} element
   * @returns {string}
   */
  const nameOf = (element) =>
    element.getAttribute("aria-label") ?? element.textContent.trim();

  /**
   * Returns what the problems call something that may lie over the line
   * under the board: Waiting, the bar, the card, or a control by its name.
   *
   * @param {Element} element
   * @returns {string}
   */
  const overName = (element) => {
    if (element.localName === "app-waiting") return "Waiting";
    if (element.matches(".bar")) return "The bar";
    if (element.matches(".card")) return "The card";
    return nameOf(element);
  };

  // The way the page plays by, as its touch buttons say it, against the
  // way the check kept, where it kept any.
  /** @type {unknown} */
  const kept = Reflect.get(window, "keptTouch");
  const touch = kept === "tap" || kept === "buttons" ? kept : "swipe";
  const shown =
    document.querySelector("app-controls .moves")?.getAttribute("data-touch") ??
    "swipe";
  if (shown !== touch) {
    problems.push(`The page plays by ${shown}, where the check kept ${touch}.`);
  }

  const element = document.querySelector("app-board");
  const squares = readRect(element?.getAttribute("data-squares") ?? null);
  if (!squares) {
    problems.push(
      "app-board doesn't say where the squares lie (data-squares).",
    );
  } else {
    if (Math.abs(squares.height - (squares.width / across) * down) > 0.5) {
      problems.push(
        `The squares are ${String(squares.width)} by ${String(squares.height)} CSS px, not ${String(across)} squares by ${String(down)}.`,
      );
    }
    const board = readRect(element?.getAttribute("data-board") ?? null);
    if (
      board &&
      (squares.x < board.x - 0.5 ||
        squares.y < board.y - 0.5 ||
        squares.x + squares.width > board.x + board.width + 0.5 ||
        squares.y + squares.height > board.y + board.height + 0.5)
    ) {
      problems.push("The squares run off the board.");
    }
    const canvas = element
      ?.querySelector("fz-phaser-canvas canvas")
      ?.getBoundingClientRect();
    if (
      canvas &&
      (squares.x < -0.5 ||
        squares.y < -0.5 ||
        squares.x + squares.width > canvas.width + 0.5 ||
        squares.y + squares.height > canvas.height + 0.5)
    ) {
      problems.push("The squares run off the canvas.");
    }
    const square = squares.width / across;
    const least = leastSquare(innerWidth, innerHeight, touch);
    if (square < least) {
      problems.push(
        `A square is ${String(square)} CSS px, under ${String(least)}.`,
      );
    }
  }

  // Pocket and Shake, and the touch buttons, as tall as a thumb needs, and
  // in the window.
  for (const control of ["Pocket", "Shake"]) {
    if (!document.querySelector(`app-controls .${control.toLowerCase()}`)) {
      problems.push(`${control} is missing.`);
    }
  }
  for (const button of document.querySelectorAll("app-controls button")) {
    const at = button.getBoundingClientRect();
    if (at.height < tallest - 0.5) {
      problems.push(
        `${nameOf(button)} is ${String(at.height)} CSS px tall, under ${String(tallest)}.`,
      );
    }
    if (!inWindow(at))
      problems.push(`${nameOf(button)} runs out of the window.`);
  }

  // Waiting, in the bar where it has room, or with the controls, under the
  // board or beside it, off it either way.
  const waiting = [...document.querySelectorAll("app-waiting")];
  const [crowd] = waiting;
  if (waiting.length !== 1 || !crowd) {
    problems.push(`Waiting shows ${String(waiting.length)} times, not once.`);
  } else {
    const at = crowd.getBoundingClientRect();
    const bar = document
      .querySelector("fz-game-bar .bar")
      ?.getBoundingClientRect();
    if (crowd.closest("fz-game-bar")) {
      if (!bar || !inside(at, bar))
        problems.push("Waiting runs out of the bar.");
    } else if (!inWindow(at)) {
      problems.push("Waiting runs out of the window.");
    } else if (
      box &&
      at.top < box.top + box.height - 0.5 &&
      at.right > box.left + 0.5 &&
      at.left < box.left + box.width - 0.5
    ) {
      problems.push("Waiting lies neither under the board nor beside it.");
    }
  }

  // The card the game opens with, its middle over the board, inside the
  // room around the board, the layer its cards show in; none, as the game
  // goes on, where the check kept a game and words for the line.
  /** @type {unknown} */
  const said = Reflect.get(window, "keptLine");
  const card = element?.querySelector("app-board-card .card");
  if (!card) {
    if (typeof said !== "string") {
      problems.push("The card over the board is missing.");
    }
  } else {
    const at = card.getBoundingClientRect();
    const room = element?.querySelector(".cards")?.getBoundingClientRect();
    if (!room || !inside(at, room)) {
      problems.push("The card runs out of the room around the board.");
    }
    const middleX = at.left + at.width / 2;
    const middleY = at.top + at.height / 2;
    if (
      box &&
      (middleX < box.left ||
        middleX > box.left + box.width ||
        middleY < box.top ||
        middleY > box.top + box.height)
    ) {
      problems.push("The card's middle lies off the board.");
    }
  }

  // The line under the board, where it shows, as the check kept it, in the
  // window, under the board, and under none of what else the page shows:
  // the controls, Waiting, the bar and a card.
  const line = element?.querySelector(".line");
  if (typeof said === "string" && line?.textContent.trim() !== said) {
    problems.push(
      line
        ? `The line under the board says "${line.textContent.trim()}", not "${said}".`
        : `The line under the board doesn't say "${said}".`,
    );
  }
  if (line) {
    const at = line.getBoundingClientRect();
    if (!inWindow(at)) {
      problems.push("The line under the board runs out of the window.");
    }
    if (box && at.top < box.top + box.height - 0.5) {
      problems.push("The line under the board lies over the board.");
    }
    const others = document.querySelectorAll(
      "app-controls button, app-waiting, fz-game-bar .bar, app-board .card",
    );
    for (const other of others) {
      const over = other.getBoundingClientRect();
      if (
        over.left < at.right - 0.5 &&
        at.left < over.right - 0.5 &&
        over.top < at.bottom - 0.5 &&
        at.top < over.bottom - 0.5
      ) {
        problems.push(`${overName(other)} lies over the line under the board.`);
      }
    }
  }
  return problems;
}

/**
 * Keeps a way to play by touch where the game keeps its settings, as
 * Settings keeps it, or none, for Swipe, and says which way it kept for
 * the inspection to read, in the page before its own scripts. It is sent
 * as its source, so it uses nothing from this module.
 *
 * @param {string} key Where the game keeps its settings.
 * @param {string | null} stored The settings as storage keeps them, or
 *   null to keep none.
 * @param {TouchWay} touch
 */
export function keepTouch(key, stored, touch) {
  if (stored !== null) localStorage.setItem(key, stored);
  Reflect.set(window, "keptTouch", touch);
}

/**
 * Keeps a game under way and a way to play by touch where the game keeps
 * them, and says which way it kept and what the line under the board will
 * say, for the inspection to read, in the page before its own scripts;
 * then, once the page has drawn the board it took up, goes on with the
 * game by its Paused card's Resume and, once the count back into play is
 * done and no card shows, drops the clump by Space on the board, as a
 * player would. It is sent as its source with {@link keepTouch},
 * `clickResumeButton()` and `pressPhaserKey()`, so it uses nothing else
 * from this module.
 *
 * @param {string} gameKey Where the game keeps a game under way.
 * @param {string} game The game as storage keeps it.
 * @param {string} settingsKey Where the game keeps its settings.
 * @param {string | null} settings The settings as storage keeps them, or
 *   null to keep none.
 * @param {TouchWay} touch The way to play by touch they keep.
 * @param {string} line What the line under the board says once the clump
 *   is dropped.
 * @param {string} drawn `PHASER_CANVAS_READY`, which this can't import.
 */
export function keepGameAndDrop(
  gameKey,
  game,
  settingsKey,
  settings,
  touch,
  line,
  drawn,
) {
  localStorage.setItem(gameKey, game);
  keepTouch(settingsKey, settings, touch);
  Reflect.set(window, "keptLine", line);
  let resumed = false;
  const step = () => {
    if (!document.querySelector(drawn)) {
      requestAnimationFrame(step);
    } else if (!resumed) {
      resumed = clickResumeButton();
      requestAnimationFrame(step);
    } else if (document.querySelector("app-board .card")) {
      requestAnimationFrame(step);
    } else {
      pressPhaserKey(document.querySelector("app-board"), {
        code: "Space",
        keyCode: 32,
      });
    }
  };
  requestAnimationFrame(step);
}

/** The design's board the line is checked over, whose clump fills the 10th row as it is dropped. */
export const LINE_BOARD = "new-shapes";

/** What the line under the board says once the clump is dropped on {@link LINE_BOARD}: the longest it says. */
export const LINE = "Level 2, new shapes";

/** What the page matches once the line under the board shows. */
const LINE_SHOWN = "app-board .line";

/** The shapes the line is checked at: every shape, at twice the pixels. */
const LINE_AT = shapesAt(2, [...SHAPES, SMALLEST]);

/**
 * The least time a page has to show the line, the check waiting too for as
 * many frames as it holds at 60 a second, up to three minutes: the count
 * back into play, some 110 frames, then the clump's drop and its row's
 * clear, which Chrome drawing WebGL in software, as CI's does, draws a few
 * frames a second at twice the pixels.
 */
const LINE_TIMEOUT_MS = 60_000;

/**
 * Returns the problems a pass found, each shape named for the pass.
 *
 * @param {LayoutProblem[]} problems
 * @param {string} pass
 * @returns {LayoutProblem[]}
 */
function namedFor(problems, pass) {
  return problems.map(({ shape, problem }) => ({
    shape: `${shape}, ${pass}`,
    problem,
  }));
}

/**
 * Returns the check of the game as it opens, played by a way to play by
 * touch.
 *
 * @param {string} url
 * @param {TouchWay} touch
 * @returns {LayoutCheck<Parameters<typeof keepTouch>>}
 */
export function openingCheck(url, touch) {
  return {
    url,
    ready: PHASER_CANVAS_READY,
    board: BOARD,
    inspect: inspectPage,
    helpers: [leastSquare],
    before: { run: keepTouch, args: [SETTINGS.key, settingsOf(touch), touch] },
  };
}

/**
 * Returns the check of the line under the board, over the game
 * {@link LINE_BOARD} sets up, played by Buttons.
 *
 * @param {string} url
 * @param {ScreenshotApi} api
 * @returns {LayoutCheck<Parameters<typeof keepGameAndDrop>>}
 */
export function lineCheck(url, api) {
  const { key, stored } = storedGame(api, LINE_BOARD);
  /** @type {BeforeLoad<Parameters<typeof keepGameAndDrop>>} */
  const before = {
    run: keepGameAndDrop,
    args: [
      key,
      stored,
      SETTINGS.key,
      settingsOf("buttons"),
      "buttons",
      LINE,
      PHASER_CANVAS_READY,
    ],
    helpers: [keepTouch, clickResumeButton, pressPhaserKey],
  };
  return {
    url,
    ready: LINE_SHOWN,
    readyTimeoutMs: LINE_TIMEOUT_MS,
    board: BOARD,
    inspect: inspectPage,
    helpers: [leastSquare],
    before,
  };
}

/**
 * Says what `checkEach()` loads the game's API with and checks the pages
 * with, each its own unless a spec hands it another.
 *
 * @typedef {object} CheckEachIo
 * @property {() => Promise<ScreenshotApi>} [load]
 * @property {typeof checkPhaserLayout} [checkShapesAndTurns]
 * @property {typeof checkLayout} [checkShapes]
 */

/**
 * Checks the layout at each shape and turn as the game opens, in each way
 * to play by touch, and beside them at each shape over the line under the
 * board, and returns what is wrong, each pass but Swipe's shapes named for
 * it. It keeps the game first, so one that can't be kept fails the check
 * before Chrome opens a page.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @param {CheckEachIo} [io]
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
  const line = lineCheck(url, await load());
  const [swiped, tapped, pressed, lined] = await whenAllSettle([
    checkShapesAndTurns(devtools, openingCheck(url, "swipe")),
    checkShapesAndTurns(devtools, openingCheck(url, "tap")),
    checkShapesAndTurns(devtools, openingCheck(url, "buttons")),
    checkShapes(devtools, line, LINE_AT),
  ]);
  return [
    ...swiped,
    ...namedFor(tapped, TOUCH_NAMES.tap),
    ...namedFor(pressed, TOUCH_NAMES.buttons),
    ...namedFor(lined, `${TOUCH_NAMES.buttons}, the line under the board`),
  ];
}

/**
 * What checks the layout: the board, its squares, the controls and Waiting
 * at each shape and turn in each way to play by touch, and the line under
 * the board at each shape.
 *
 * @type {LayoutScript}
 */
export const LAYOUT_SCRIPT = {
  game: "Fuzz Dump",
  root: join(import.meta.dirname, ".."),
  check: checkEach,
  holds: `at each shape and turn, played by Swipe, Tap a column and Buttons: ${PHASER_CHECKED_AT}; and the line under the board at each shape`,
};

if (import.meta.main) {
  process.exitCode = await runLayoutScript(LAYOUT_SCRIPT);
}
