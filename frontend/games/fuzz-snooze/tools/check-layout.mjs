#!/usr/bin/env node
/**
 * Checks Fuzz Snooze's layout in a headless Chrome, which jsdom can't: the
 * build is served as `yarn preview` serves it and opened at each shape a
 * game is laid out for (`@fz/dev/layout`), and at the smallest phone, at
 * twice the pixels, and turned from upright to its side and back, once in
 * each way to slide by touch: by Drag, as a new player opens it, under the
 * card it starts from; by Tap, that card put away, the line asking for the
 * first move; and by Buttons, begun and paused, under Paused. The last two
 * have a best score to show.
 *
 *   yarn build
 *   yarn check:layout
 *
 * At each shape the page must report no error and not scroll, and the
 * sky, as `@fz/dev/layout` inspects a board drawn with Phaser, must be drawn
 * on its canvas at the board's pixel ratio, 9 widths across and 14 down, in
 * the window, where the placeholder drew it, to the pixel, and inside the
 * focus ring, with the card, where one shows, on it. The card, the line and
 * the strip must be those the pass brings the page to, and the card show all
 * it holds. 1 width of the sky must be at least the floor `askedOf()` gives
 * the window. The readouts, the line, the strip, Jolt and the keys must
 * each show where the window has a place for them, and nowhere else: on
 * their own side of the sky, in the window, off each other and the bar, with
 * room for all they hold, for the figures of a game far longer than most,
 * and for what the line says as each wave comes. Every button must be at
 * least 44 CSS px across and down. It prints what is wrong and fails, or says
 * the layout holds.
 */
import { join } from "node:path";
import {
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  checkPhaserLayout,
  dispatchPhaserKey,
  inspectButtonSizes,
  namedLayoutProblems,
  runLayoutScript,
  whenAllSettle,
} from "@fz/dev/layout";
import { versionedJson } from "@fz/dev/script";
import { loadScreenshotApi, storedBest } from "./stored_game.mjs";

/** @import { DevToolsConnection } from "@fz/dev/chrome" */
/**
 * @import {
 *   BoardBox,
 *   LayoutCheck,
 *   LayoutProblem,
 *   LayoutScript,
 *   PhaserBoard,
 * } from "@fz/dev/layout"
 */
/** @import { ScreenshotApi } from "../src/testing/script_api.ts" */
/** @import { TouchWay } from "../src/view/input/touch.ts" */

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
 * Says how a page stands once a pass has brought it to where it is
 * inspected.
 *
 * @typedef {object} Stand
 * @property {TouchWay} way The way it slides you by touch.
 * @property {string | null} card The title of the card over the sky, or null
 *   for none.
 * @property {string | null} line What the line says, or null for nothing.
 */

/**
 * Says the most the parts around the sky ever show.
 *
 * @typedef {object} Most
 * @property {readonly string[]} figures Each figure the readouts show, in
 *   their order.
 * @property {readonly string[]} lines What the line says, each time.
 */

/**
 * Names something a pass presses, as a player would: a button, on the card
 * over the sky or on the bar, by its words, or Space, held from then on.
 *
 * @typedef {"Play" | "Pause" | "Space"} Press
 */

/**
 * Describes a pass of the check over every shape and turn.
 *
 * @typedef {object} Pass
 * @property {string} name What the problems it finds call it.
 * @property {boolean} best Whether a best score is kept, for the readouts to
 *   show.
 * @property {readonly Press[]} presses What brings the page to how it is to
 *   stand, in order.
 * @property {string} ready What the page matches once it stands so.
 * @property {Stand} stand
 */

/**
 * The passes, one in each way to slide by touch, which between them show
 * each card over the sky, and the line saying the most it does as a game
 * begins.
 *
 * @type {readonly Pass[]}
 */
export const PASSES = [
  {
    name: "Drag, as it opens",
    best: false,
    presses: [],
    ready: PHASER_CANVAS_READY,
    stand: { way: "drag", card: "Fuzz Snooze", line: null },
  },
  {
    name: "Tap, before the first move",
    best: true,
    presses: ["Play"],
    ready: "app-line p",
    stand: { way: "tap", card: null, line: "Press ← or → to start." },
  },
  {
    name: "Buttons, paused",
    best: true,
    presses: ["Play", "Space", "Pause"],
    ready: "app-board-card .card-actions",
    stand: { way: "buttons", card: "Paused", line: null },
  },
];

/**
 * Says what a window asks of the page.
 *
 * @typedef {object} Asked
 * @property {number} leastWidth The least 1 width of the sky may be, in CSS
 *   px.
 * @property {boolean} beside Whether the parts stand on either side of the
 *   sky, rather than over it and under it.
 * @property {boolean} keys Whether the keys are listed.
 */

/**
 * Returns what a window of a width and a height asks of the page, or
 * undefined for one the check is never opened at.
 *
 * Each floor is the largest whole number of CSS px the sky keeps there: a
 * copy of those in `src/testing/stages.ts`, which the spec holds to them. It
 * runs in the page, so it uses nothing from this module.
 *
 * @param {number} width
 * @param {number} height
 * @returns {Asked | undefined}
 */
export function askedOf(width, height) {
  /** @type {Readonly<Record<string, Asked>>} */
  const windows = {
    // Roomy.
    "1280 800": { leastWidth: 48, beside: true, keys: true },
    // A phone upright, and on its side.
    "390 844": { leastWidth: 40, beside: false, keys: false },
    "844 390": { leastWidth: 25, beside: true, keys: false },
    // A small phone in its browser's bars, upright, and on its side.
    "375 553": { leastWidth: 25, beside: false, keys: false },
    "568 320": { leastWidth: 20, beside: true, keys: false },
    // The smallest phone, upright.
    "320 480": { leastWidth: 20, beside: false, keys: false },
  };
  return windows[`${width} ${height}`];
}

/**
 * Returns whether a rectangle lies inside another, to half a pixel. It runs
 * in the page, so it uses nothing from this module.
 *
 * @param {DOMRect} inner
 * @param {{ left: number, top: number, right: number, bottom: number }} outer
 * @returns {boolean}
 */
export function liesInside(inner, outer) {
  return (
    inner.left >= outer.left - 0.5 &&
    inner.top >= outer.top - 0.5 &&
    inner.right <= outer.right + 0.5 &&
    inner.bottom <= outer.bottom + 0.5
  );
}

/**
 * Returns whether an element has room for all it holds: its words, and what
 * stands in it, but for what only a screen reader reads. It runs in the page,
 * so it uses nothing from this module but `liesInside()`, sent with it.
 *
 * @param {Element} element
 * @returns {boolean}
 */
export function holdsAll(element) {
  const at = element.getBoundingClientRect();
  return (
    element.scrollWidth <= element.clientWidth + 1 &&
    element.scrollHeight <= element.clientHeight + 1 &&
    [...element.children]
      .filter((child) => !child.matches(".fz-visually-hidden"))
      .every((child) => liesInside(child.getBoundingClientRect(), at))
  );
}

/**
 * Returns what is wrong with the parts around the sky, given where the sky
 * lies and what the window asks: one missing, or shown where it has no
 * place; not on its own side of the sky, clear of the sky's edge; out of the
 * window; holding more than it has room for; or over another or the bar. It
 * runs in the page, so it uses nothing from this module but `liesInside()`
 * and `holdsAll()`, sent with it.
 *
 * @param {BoardBox} box
 * @param {Asked} asked
 * @param {TouchWay} way The way the page slides you by touch: only its
 *   buttons have a place beside the sky.
 * @returns {string[]}
 */
export function inspectParts(box, { beside, keys }, way) {
  /** How thick the edge drawn around the sky is, in CSS px. */
  const edge = 2;
  const sky = {
    left: box.left - edge,
    top: box.top - edge,
    right: box.left + box.width + edge,
    bottom: box.top + box.height + edge,
  };
  const parts = [
    { name: "app-readouts", shows: true, side: beside ? "left of" : "over" },
    { name: "app-line", shows: true, side: beside ? "left of" : "under" },
    {
      name: "app-strip",
      shows: !beside || way === "buttons",
      side: beside ? "left of" : "under",
    },
    { name: "app-jolt", shows: true, side: beside ? "right of" : "under" },
    { name: "app-keys", shows: keys, side: "right of" },
  ];

  /** @type {string[]} */
  const problems = [];
  /** @type {{ name: string, at: DOMRect }[]} */
  const placed = [];
  for (const { name, shows, side } of parts) {
    const part = document.querySelector(name);
    const at = part?.getBoundingClientRect();
    // One a stylesheet hides has no size.
    if (!part || !at?.width || !at.height) {
      if (shows) problems.push(`${name} is missing.`);
      continue;
    }
    if (!shows) {
      problems.push(`${name} shows, where it has no place.`);
      continue;
    }
    const clear =
      (side === "left of" && at.right <= sky.left + 0.5) ||
      (side === "right of" && at.left >= sky.right - 0.5) ||
      (side === "over" && at.bottom <= sky.top + 0.5) ||
      (side === "under" && at.top >= sky.bottom - 0.5);
    if (!clear) problems.push(`${name} doesn't lie ${side} the sky.`);
    const page = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    if (!liesInside(at, page)) problems.push(`${name} runs out of the window.`);
    if (!holdsAll(part))
      problems.push(`${name} holds more than it has room for.`);
    placed.push({ name, at });
  }

  const bar = document.querySelector("fz-game-bar .bar");
  if (bar) placed.push({ name: "The bar", at: bar.getBoundingClientRect() });
  placed.forEach(({ name, at }, index) => {
    for (const other of placed.slice(index + 1)) {
      if (
        at.left < other.at.right - 0.5 &&
        other.at.left < at.right - 0.5 &&
        at.top < other.at.bottom - 0.5 &&
        other.at.top < at.bottom - 0.5
      ) {
        problems.push(`${other.name} lies over ${name}.`);
      }
    }
  });
  return problems;
}

/**
 * Returns what is wrong with how the page stands against how the pass
 * brought it to stand: another card over the sky, or one that cuts off what
 * it holds; other words in the line; or a strip for another way to slide by
 * touch. It runs in the page, so it uses nothing from this module but
 * `holdsAll()`, sent with it.
 *
 * @param {Stand} stand
 * @returns {string[]}
 */
export function inspectStand({ way, card, line }) {
  /** @type {string[]} */
  const problems = [];
  /**
   * Returns the words of an element, or null where the page shows none.
   *
   * @param {string} selector
   * @returns {string | null}
   */
  const wordsOf = (selector) =>
    document.querySelector(selector)?.textContent.trim() ?? null;
  /**
   * Returns words as a problem quotes them, or that there are none.
   *
   * @param {string | null} words
   * @returns {string}
   */
  const quoted = (words) => (words === null ? "nothing" : `"${words}"`);

  const title = wordsOf("app-board-card .card-title");
  if (title !== card) {
    problems.push(
      `The card over the sky says ${quoted(title)}, not ${quoted(card)}.`,
    );
  }
  const shown = document.querySelector("app-board-card .card");
  if (shown && !holdsAll(shown)) {
    problems.push("The card over the sky cuts off what it holds.");
  }
  const said = wordsOf("app-line p");
  if (said !== line) {
    problems.push(`The line says ${quoted(said)}, not ${quoted(line)}.`);
  }

  // The strip's hint starts with the way it is for, "Drag to slide", and
  // buttons have none.
  const strip = document.querySelector("app-strip");
  if (strip) {
    const hint = wordsOf("app-strip p")?.toLowerCase() ?? "buttons";
    if (!hint.startsWith(way)) {
      problems.push(
        `The strip is for "${hint}", where the page slides by ${way}.`,
      );
    }
  }
  return problems;
}

/**
 * Returns what is wrong with the readouts and the line once they show the
 * most they ever do, in place of what they show, which they then show again:
 * a readout too many or too few, or words either has no room for. The line
 * is held to its words only while it says something. It runs in the page, so
 * it uses nothing from this module but `holdsAll()`, sent with it.
 *
 * @param {Most} most
 * @returns {string[]}
 */
export function inspectMost({ figures, lines }) {
  /** @type {string[]} */
  const problems = [];
  /**
   * Returns whether a part has room for other words than its own, one for
   * each of the elements that hold them.
   *
   * @param {string} name
   * @param {readonly Element[]} elements
   * @param {readonly string[]} words
   * @returns {boolean}
   */
  const hasRoomFor = (name, elements, words) => {
    const part = document.querySelector(name);
    // The text the page wrote, rather than another in its place, which the
    // page would not write to again.
    const texts = elements.map(({ firstChild }) => firstChild);
    const own = texts.map((text) => text?.nodeValue ?? null);
    /**
     * Writes words in place of those the elements hold.
     *
     * @param {readonly (string | null)[]} written
     */
    const write = (written) => {
      texts.forEach((text, at) => {
        if (text) text.nodeValue = written[at] ?? null;
      });
    };
    write(words);
    const holds = part === null || holdsAll(part);
    write(own);
    return holds;
  };

  const values = [...document.querySelectorAll("app-readouts dd")];
  if (values.length !== figures.length) {
    problems.push(
      `The readouts show ${values.length} figures, not ${figures.length}.`,
    );
  } else if (!hasRoomFor("app-readouts", values, figures)) {
    problems.push(`app-readouts has no room for ${figures.join(" and ")}.`);
  }
  const line = [...document.querySelectorAll("app-line p")];
  const over = lines.find((words) => !hasRoomFor("app-line", line, [words]));
  if (over !== undefined) {
    problems.push(`app-line has no room for "${over}".`);
  }
  return problems;
}

/**
 * Returns what is wrong with the page beside what `@fz/dev/layout` finds of
 * the sky, given where the sky lies: how it stands, as `inspectStand()` has
 * it; the most the parts ever show, as `inspectMost()` has it; 1 width under
 * the floor `askedOf()` gives the window; the parts around the sky, as
 * `inspectParts()` has them; and a button under 44 CSS px across or down. It
 * runs in the page, so it uses nothing from this module but those and
 * `inspectButtonSizes()`, sent with it.
 *
 * @param {BoardBox} [box]
 * @returns {string[]}
 */
export function inspectPage(box) {
  const leastButton = 44;
  /** @type {Stand} */
  const stand = Reflect.get(window, "stand");
  /** @type {Most} */
  const most = Reflect.get(window, "most");
  const asked = askedOf(innerWidth, innerHeight);
  if (!asked) {
    return [
      `The check doesn't say what a window ${innerWidth} by ${innerHeight} asks.`,
    ];
  }
  const problems = [
    ...inspectStand(stand),
    ...inspectMost(most),
    ...inspectButtonSizes(leastButton),
  ];
  // The board's own inspection says where the sky's place is missing.
  if (!box) return problems;
  if (box.unit < asked.leastWidth - 0.01) {
    problems.push(
      `1 width of the sky is ${box.unit} CSS px, under ${asked.leastWidth}.`,
    );
  }
  return [...problems, ...inspectParts(box, asked, stand.way)];
}

/**
 * Keeps what a page's storage holds and says how the page is to stand and the
 * most it ever shows, for the inspection to read, in the page before its own
 * scripts; then, once the sky is drawn, makes each press in turn as the page
 * comes to take it. It is
 * sent as its source with `dispatchPhaserKey()`, so it uses nothing else
 * from this module.
 *
 * @param {Readonly<Record<string, string>>} stored What storage holds, by
 *   its key.
 * @param {{ readonly stand: Stand, readonly most: Most }} held What the page
 *   is held to.
 * @param {readonly Press[]} presses
 * @param {string} drawn `PHASER_CANVAS_READY`, which this can't import.
 */
export function bringTo(stored, held, presses, drawn) {
  for (const [key, value] of Object.entries(stored)) {
    localStorage.setItem(key, value);
  }
  Object.assign(window, held);
  /**
   * Makes a press, and returns whether the page took it: a button once it
   * shows and does something, and Space once the line asks for the first
   * move, which it makes.
   *
   * @param {Press} press
   * @returns {boolean}
   */
  const took = (press) => {
    if (press === "Space") {
      if (!document.querySelector("app-line p")) return false;
      dispatchPhaserKey(document.querySelector("app-board"), "keydown", {
        code: "Space",
        keyCode: 32,
      });
      return true;
    }
    const button = [
      ...document.querySelectorAll(
        "app-board-card button, fz-game-bar button:not([aria-disabled])",
      ),
    ].find((each) => each.textContent.trim() === press);
    if (!(button instanceof HTMLElement)) return false;
    button.click();
    return true;
  };
  const left = [...presses];
  const step = () => {
    const [next] = left;
    if (next === undefined) return;
    if (document.querySelector(drawn) && took(next)) left.shift();
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * Returns what a page's storage holds for a pass: the way it slides by touch,
 * but for Drag, which a new player slides by, and a best score, where the
 * pass has one.
 *
 * @param {ScreenshotApi} api
 * @param {Pass} pass
 * @returns {Readonly<Record<string, string>>}
 */
export function storedFor(api, { best, stand: { way } }) {
  const { key, version } = SETTINGS;
  return {
    ...(way === "drag" ? {} : { [key]: versionedJson(version, { way }) }),
    ...(best ? storedBest(api, LONG_GAME.score) : {}),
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
 * Returns the check of a pass.
 *
 * @param {string} url
 * @param {ScreenshotApi} api
 * @param {Pass} pass
 * @returns {LayoutCheck<Parameters<typeof bringTo>>}
 */
export function checkOf(url, api, pass) {
  const { presses, ready, stand } = pass;
  return {
    url,
    ready,
    board: stand.card === null ? BARE_BOARD : BOARD,
    inspect: inspectPage,
    helpers: [
      askedOf,
      liesInside,
      holdsAll,
      inspectStand,
      inspectMost,
      inspectParts,
      inspectButtonSizes,
    ],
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
 * Checks the layout at each shape and turn, a pass beside the others, and
 * returns what is wrong, each shape named for its pass.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @param {object} [io]
 * @param {() => Promise<ScreenshotApi>} [io.load]
 * @param {typeof checkPhaserLayout} [io.runCheck]
 * @returns {Promise<LayoutProblem[]>}
 */
export async function checkEach(
  devtools,
  url,
  { load = loadScreenshotApi, runCheck = checkPhaserLayout } = {},
) {
  const api = await load();
  const found = await whenAllSettle(
    PASSES.map(async (pass) =>
      namedLayoutProblems(
        await runCheck(devtools, checkOf(url, api, pass)),
        pass.name,
      ),
    ),
  );
  return found.flat();
}

/** @type {LayoutScript} */
export const LAYOUT_SCRIPT = {
  game: "Fuzz Snooze",
  root: join(import.meta.dirname, ".."),
  check: checkEach,
  holds: `at each shape and turn, sliding by Drag, Tap and Buttons: ${PHASER_CHECKED_AT}`,
};

if (import.meta.main) {
  process.exitCode = await runLayoutScript(LAYOUT_SCRIPT);
}
