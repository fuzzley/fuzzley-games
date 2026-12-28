// What the layout check asks of a page, and what it finds wrong there. Every
// function here runs in the page, sent as its source, so it uses nothing from
// this module but the functions `INSPECT_HELPERS` sends with it.

import { inspectButtonSizes, liesInside, liesOver } from "@fz/dev/layout";

/** @import { BoardBox } from "@fz/dev/layout" */
/** @import { TouchWay } from "../../src/view/input/touch.ts" */

/**
 * Says how a page stands once a pass has brought it to where it is
 * inspected.
 *
 * @typedef {object} Stand
 * @property {TouchWay} way The way it slides you by touch.
 * @property {string | null} card The title of the card over the sky, or null
 *   for none.
 * @property {string | null} line What the line says, or null for nothing.
 * @property {OpenDialog | null} dialog The dialog open over the page, or null
 *   for none.
 */

/**
 * Describes a dialog open over the page.
 *
 * @typedef {object} OpenDialog
 * @property {string} title
 * @property {boolean} scrolls Whether it may hold more than it shows, and
 *   scroll down to it.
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
 * copy of those in `src/testing/stages.ts`, which the spec holds to them.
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
 * Returns whether an element has room for all it holds: its words, and what
 * stands in it, but for what only a screen reader reads, or no one.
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
      .filter((child) => !child.matches(".fz-visually-hidden, [hidden]"))
      .every((child) => liesInside(child.getBoundingClientRect(), at))
  );
}

/**
 * Returns what is wrong with the parts around the sky, given where the sky
 * lies and what the window asks: one missing, or shown where it has no
 * place; not on its own side of the sky, clear of the sky's edge; out of the
 * window; holding more than it has room for; or over another or the bar.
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
    if (!liesInside(at)) problems.push(`${name} runs out of the window.`);
    if (!holdsAll(part))
      problems.push(`${name} holds more than it has room for.`);
    placed.push({ name, at });
  }

  const bar = document.querySelector("fz-game-bar .bar");
  if (bar) placed.push({ name: "The bar", at: bar.getBoundingClientRect() });
  placed.forEach(({ name, at }, index) => {
    for (const other of placed.slice(index + 1)) {
      if (liesOver(other.at, at)) {
        problems.push(`${other.name} lies over ${name}.`);
      }
    }
  });
  return problems;
}

/**
 * Returns what is wrong with how the page stands against how the pass
 * brought it to stand: another card over the sky, or one that cuts off what
 * it holds; other words in the line; a strip for another way to slide by
 * touch; or another dialog, or one that runs out of the window or cuts off
 * what it holds.
 *
 * @param {Stand} stand
 * @returns {string[]}
 */
export function inspectStand({ way, card, line, dialog }) {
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

  const heading = wordsOf("dialog[open] h2");
  const asked = dialog?.title ?? null;
  if (heading !== asked) {
    problems.push(
      `The dialog open is ${quoted(heading)}, not ${quoted(asked)}.`,
    );
  }
  const opened = document.querySelector("dialog[open]");
  if (!opened || !dialog) return problems;
  const sheet = opened.querySelector(".card");
  if (!sheet) return [...problems, "The dialog open has no card to measure."];
  if (!liesInside(sheet.getBoundingClientRect())) {
    problems.push("The dialog open runs out of the window.");
  }
  const scrollsDown = ["auto", "scroll"].includes(
    getComputedStyle(sheet).overflowY,
  );
  const holds =
    dialog.scrolls && scrollsDown
      ? sheet.scrollWidth <= sheet.clientWidth + 1
      : holdsAll(sheet);
  if (!holds) problems.push("The dialog open cuts off what it holds.");
  return problems;
}

/**
 * Returns what is wrong with the readouts and the line once they show the
 * most they ever do, in place of what they show, which they then show again:
 * a readout too many or too few, or words either has no room for. The line
 * is held to its words only while it says something.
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
 * `inspectParts()` has them; and a button under 44 CSS px across or down.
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
  // No sky is checked under a dialog; elsewhere the board's own inspection
  // says where its place is missing.
  if (!box) return problems;
  if (box.unit < asked.leastWidth - 0.01) {
    problems.push(
      `1 width of the sky is ${box.unit} CSS px, under ${asked.leastWidth}.`,
    );
  }
  return [...problems, ...inspectParts(box, asked, stand.way)];
}

/** What `inspectPage()` and the functions it calls use by name in the page. */
export const INSPECT_HELPERS = [
  askedOf,
  liesInside,
  liesOver,
  holdsAll,
  inspectStand,
  inspectMost,
  inspectParts,
  inspectButtonSizes,
];
