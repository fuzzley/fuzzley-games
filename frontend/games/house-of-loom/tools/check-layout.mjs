#!/usr/bin/env node
/**
 * Checks Liana's House of Loom's layout in a headless Chrome, which jsdom
 * can't: the build is served as `yarn preview` serves it and opened at each
 * shape the dressing room is laid out for, at twice the pixels, and turned
 * from upright to its side and back.
 *
 *   yarn build
 *   yarn check:layout
 *
 * The shapes are `@fz/dev/layout`'s, the smallest phone among them, the
 * phones held upright between, 320 by 568, 360 by 640, 375 by 667 and 412 by
 * 915, and a phone on its side, 667 by 375. At each the page must report no
 * error and not scroll, though the shelves may scroll inside themselves, as
 * they do on the smallest; and every control of the bar must lie in the
 * window. The stage must be drawn on its canvas at the window's pixel ratio,
 * lie whole in the window and on the canvas, at least 160 CSS px a side, off
 * the bar, the panel and the shelves, its corner buttons on it. The top
 * panel's words and buttons, where it says the place, must lie whole on it,
 * none over another. Every button shown must be at least 44 CSS px across
 * and down, but a page's dot, beside the arrows that turn the pages; a tile
 * at least 84 on the design's phone and a desk, 72 on a shorter or narrower
 * phone held upright, and 44 on a phone on its side; a tab 52 tall; and a
 * swatch 44 across and down. The stage's corners must be drawn round, as its
 * well rounds them: the canvas shows nothing a sixth of the way along the
 * radius in from each. The fuzzball's button must lie over the fuzzball the
 * scene drew: the fur of the color most of its middle shows must reach the
 * button's edges, and no further, to within 15% of its width.
 *
 * It checks the page a new player opens, the plain fuzzball on the hats' shelf,
 * Liana's welcome open over it with Less motion on: its card whole in the
 * window, Liana whole over its top edge, taking a tap on her head and letting
 * one over the card through, and what it says scrolling inside its stitch where
 * it runs taller. Each other page takes up a game kept as the game keeps one
 * (in `stored_game.mjs`) and presses its way from Liana's welcome, as a player
 * would, to: a fuzzball dressed in every slot (`DRESSED`), seated, on the
 * clingers' shelf with its swatches and Shake off; the parlor as a game finds
 * it (`IN_PARLOR`), each spot's button on the stage; the house card open
 * (`AT_HOUSE`), whole in the window, each place's tile whole on it and its
 * name not cut short; a request in play (`IN_REQUEST`), Hint and Done whole on
 * the top panel; its result, Done pressed with Less motion on (`BEANIE_ON`),
 * the sheet whole in the window; the front door's card (`AT_FRONT_DOOR`),
 * whole in the window, each visit's tile 44 CSS px tall and 24 across, as 9
 * in a row leave on the smallest phone; and a guest staying in the guest room
 * (`IN_GUEST`), each spot's button on the stage and Hint and Done whole on
 * the top panel over its 3 wishes. At a desk's height,
 * a phone's and a phone's on its side, it checks Looks over 24 looks kept
 * (`ALBUM_FULL`, its fuzzball at Frizzy), Looks pressed, and Your picture of
 * the dressed fuzzball, Picture pressed with Less motion on: each card whole in
 * the window, scrolling inside itself where what it holds runs taller. Each
 * card, sheet and Liana is measured where it comes to rest, what it plays to
 * come into place finished first, as a Chrome drawing slowly may not have begun
 * it even with Less motion.
 *
 * It prints what is wrong and fails, or says the layout holds.
 */
import { join } from "node:path";
import {
  PHASER_CANVAS_READY,
  SHAPES,
  SMALLEST,
  TURNS,
  checkLayout as checkShapes,
  checkTurns,
  runLayoutScript,
  shapesAt,
  whenAllSettle,
} from "@fz/dev/layout";
import { versionedJson } from "@fz/dev/script";
import {
  ALBUM_FULL,
  AT_FRONT_DOOR,
  AT_HOUSE,
  BEANIE_ON,
  DRESSED,
  IN_GUEST,
  IN_PARLOR,
  IN_REQUEST,
  loadKeptGame,
  storedGame,
} from "./stored_game.mjs";

/** @import { DevToolsConnection } from "@fz/dev/chrome" */
/** @import { Press } from "./stored_game.mjs" */
/** @import { LayoutCheck, LayoutProblem, LayoutScript, LayoutScriptOptions, Shape, Turn } from "@fz/dev/layout" */

const ROOT = join(import.meta.dirname, "..");

/** The device pixels to a CSS pixel every shape and turn is checked at, so the canvas's backing size is tested. */
const RATIO = 2;

/**
 * The shapes the dressing room is checked at, as its shelves were laid out
 * for them: every game's, the smallest phone, the phones held upright
 * between them, and a phone on its side 667 by 375, whose top panel lies
 * over the stage, as the small one's does, but wider.
 *
 * @type {readonly Shape[]}
 */
export const LAYOUT_SHAPES = shapesAt(RATIO, [
  ...SHAPES,
  SMALLEST,
  {
    name: "phone portrait, 320 by 568",
    viewport: { width: 320, height: 568, deviceScaleFactor: 1 },
  },
  {
    name: "phone portrait, 360 by 640",
    viewport: { width: 360, height: 640, deviceScaleFactor: 1 },
  },
  {
    name: "phone portrait, 375 by 667",
    viewport: { width: 375, height: 667, deviceScaleFactor: 1 },
  },
  {
    name: "large phone portrait",
    viewport: { width: 412, height: 915, deviceScaleFactor: 1 },
  },
  {
    name: "phone landscape, 667 by 375",
    viewport: { width: 667, height: 375, deviceScaleFactor: 1 },
  },
]);

/**
 * The shapes Looks and Your picture are checked at, a desk's, a phone's
 * height and the least height a phone on its side leaves, where even Your
 * picture scrolls inside itself; every check of the other passes holds
 * there too. A name `@fz/dev/layout` no longer has fails the check as it
 * loads, rather than checking at fewer shapes.
 *
 * @type {readonly Shape[]}
 */
const CARD_SHAPES = ["roomy", "phone portrait", "small phone landscape"].map(
  (name) => {
    const shape = LAYOUT_SHAPES.find((each) => each.name === name);
    if (shape === undefined) {
      throw new Error(`The layout check has no shape named ${name}.`);
    }
    return shape;
  },
);

/**
 * The turns the dressing room is checked through, at the shapes' pixel
 * ratio.
 *
 * @type {readonly Turn[]}
 */
const LAYOUT_TURNS = TURNS.map((turn) => ({
  ...turn,
  from: { ...turn.from, deviceScaleFactor: RATIO },
  to: { ...turn.to, deviceScaleFactor: RATIO },
}));

/**
 * What a page should show of the game it took up: the shelf open, by its
 * tab's word, and whether its swatches show.
 *
 * @typedef {object} Shelf
 * @property {string} tab
 * @property {boolean} swatches
 */

/**
 * The least time a page has to draw the stage, the check waiting too for as
 * many frames as it holds at 60 a second, up to a minute: longer than
 * `@fz/dev/layout`'s 10 s, as the scene loads Phaser and the art's chunk
 * before it draws, which CI's Chrome, drawing in software, does slowly.
 */
const READY_TIMEOUT_MS = 20_000;

/**
 * Matches the page once it has pressed every button it was given, and
 * neither Liana's welcome nor a visit's arrival, which a press closed, is
 * open still, as one closing is for a moment.
 */
export const PRESSED =
  "html[data-taken]:not(:has(app-welcome dialog[open], app-visit-arrival-sheet dialog[open]))";

/** Matches the house card once it has loaded and opened, which Just play opens; its places show once the view's parts have arrived. */
const HOUSE_CARD_OPEN = "app-house-card dialog[open]";

/** Matches the front door's card once its chunk has loaded and it has opened, which Grant wishes opens. */
const FRONT_DOOR_OPEN = "app-front-door dialog[open]";

/** Matches a request's result once Done has raised it, its stars lit and its gift off the loom. */
const RESULT_SHOWN = "app-visit-result-sheet dialog[open] .gift-name";

/** Matches the top panel's Looks, the dressing room's one secondary button. */
const LOOKS_BUTTON = "app-panel .actions .fz-button-secondary";

/** Matches the top panel's Picture, its main button. */
const PICTURE_BUTTON = "app-panel .actions .fz-button-primary";

/** Matches Done, on the top panel while a visit is in play. */
const DONE_BUTTON = "app-panel .side .fz-button-primary";

/** Matches Looks once its chunk has loaded and it has opened, the picture of the 24th look kept, after Keep this look, drawn. */
const LOOKS_SHOWN = "app-looks dialog[open] li:nth-child(25) img";

/** Matches Your picture once it has opened, its print showing the picture painted, which takes the room of its square before it loads. */
const PICTURE_SHOWN = "app-your-picture dialog[open] .print img";

/** Matches Liana's welcome once its chunk has loaded and it has opened over a new player's game, Liana drawn over it once the view's parts have arrived. */
const WELCOME_SHOWN = "app-welcome dialog[open] .liana img";

/**
 * The settings, Less motion on, as storage keeps them for the checks of
 * Liana's welcome, whose card rises and whose choices pop in, of a request
 * begun, whose visitor hops in once Start is pressed, and of its result.
 *
 * The visitor's hops, and Done's jump under the result, play on as the
 * page is checked, and in a Chrome whose frames come slowly, as CI's
 * software WebGL does while other checks run, the fuzzball is still in the
 * air, off its button. The key and the
 * version are copies of `SETTINGS_KEY` and `SETTINGS_VERSION` in
 * `src/app/play/settings.service.ts`, the shell's, which the scripts can't
 * import; the shell drops settings stored under another version.
 *
 * @type {Readonly<Record<string, string>>}
 */
const LESS_MOTION = {
  "house-of-loom-settings": versionedJson(1, { lessMotion: true }),
};

/**
 * Returns what is wrong with the page beside what `@fz/dev/layout` checks of
 * every game: the shelf open not the one the game kept, or no swatches where
 * it shows them; the stage's canvas not drawn at the window's pixel ratio;
 * the stage out of the window or off the canvas, under 160 CSS px a side, or
 * over the bar, the panel or the shelves; a corner button or a spot's off
 * it; the house card, where it is open, out of the window, a place's tile
 * not whole on it or its name cut short; a place's words or a button on the
 * top panel off it, or over one another; Done off the top panel; a visit's
 * sheet out of the window; the front door's card out of the window, or a
 * visit's tile on it past it either side, or under 24 CSS px across or 44
 * down; Looks or Your picture, where one is open, out of the window, or
 * holding more than it shows without scrolling; Liana's welcome, where it is
 * open, or Liana over it, out of the window, a tap on her head falling
 * through to the dialog, or one on her over the card taken, or what it says
 * running taller than it shows without scrolling; a button shown under 44
 * CSS px across or down, a swatch and a spot's among them, but a page's dot
 * and a visit's tile; a tile under the least the window's shape asks; a tab
 * under 52 CSS px tall or its word cut short; a corner of the stage the
 * scene drew square; and the fuzzball's button off the fuzzball the scene
 * drew. It runs in the page, so it uses nothing from this module.
 *
 * @returns {string[]}
 */
export function inspectPage() {
  /** @type {string[]} */
  const problems = [];
  const leastButton = 44;
  const leastStage = 160;
  const leastTab = 52;
  // The plan's tile: 84 on the design's phone, 390 wide and tall enough for
  // the panel over the stage, and on a desk; 72 on a phone held upright
  // shorter or narrower than that, as on one 320 wide; and a finger's 44 on
  // a phone on its side, whose tiles shrink with its height.
  const onItsSide = innerWidth > innerHeight && innerHeight < 720;
  const designs = innerWidth >= 390 && innerHeight >= 720;
  const leastTile = onItsSide ? leastButton : designs ? 84 : 72;
  // How far the fur under the fuzzball's button may run from its edges, as
  // a share of its width: the fuzzball breathes, and its fluff and a seat
  // move it a little in its box.
  const furSlack = 0.15;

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
   * Returns whether two rectangles share more than half a pixel's width.
   *
   * @param {DOMRect} a
   * @param {DOMRect} b
   * @returns {boolean}
   */
  const overlaps = (a, b) =>
    a.left < b.right - 0.5 &&
    b.left < a.right - 0.5 &&
    a.top < b.bottom - 0.5 &&
    b.top < a.bottom - 0.5;

  /**
   * Returns where an element's words run and where it lies, where they run
   * past it either side by more than half a pixel, or null.
   *
   * The words are measured themselves, as an element's scroll width leaves
   * out what runs past its start, as where it centers them.
   *
   * @param {Element} element
   * @returns {{ run: DOMRect, box: DOMRect } | null}
   */
  const runPast = (element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const run = range.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return run.left < box.left - 0.5 || run.right > box.right + 0.5
      ? { run, box }
      : null;
  };

  /**
   * Returns where an element's words show: its box, widened to where they
   * run past it either side, unless it clips them.
   *
   * @param {Element} element
   * @returns {DOMRect}
   */
  const wordsAt = (element) => {
    const box = element.getBoundingClientRect();
    if (getComputedStyle(element).overflowX !== "visible") return box;
    const range = document.createRange();
    range.selectNodeContents(element);
    const run = range.getBoundingClientRect();
    const left = Math.min(box.left, run.left);
    const right = Math.max(box.right, run.right);
    return new DOMRect(left, box.top, right - left, box.height);
  };

  /**
   * Returns a rectangle as the problems say it.
   *
   * @param {{ left: number, top: number, width: number, height: number }} at
   * @returns {string}
   */
  const said = ({ left, top, width, height }) =>
    `${width} by ${height} CSS px at ${left}, ${top}`;

  /**
   * Returns a button's name, as a screen reader says it: its label, its
   * words, its tooltip.
   *
   * @param {Element} button
   * @returns {string}
   */
  const nameOf = (button) =>
    button.getAttribute("aria-label") ??
    (button.textContent.trim() || (button.getAttribute("title") ?? ""));

  /**
   * Returns the buttons a selector matches that the page shows, out of
   * sight as in a closed dialog taking no room, each with where it lies.
   *
   * @param {string} selector
   * @returns {[Element, DOMRect][]}
   */
  const shown = (selector) =>
    [...document.querySelectorAll(selector)]
      .map(
        (element) =>
          /** @type {[Element, DOMRect]} */ ([
            element,
            element.getBoundingClientRect(),
          ]),
      )
      .filter(([, at]) => at.width > 0 && at.height > 0);

  /**
   * Returns what a selector matches that the page shows, each with where it
   * lies once what it plays to come into place, such as a card's rise as it
   * opens, has finished.
   *
   * Anything it plays on and on is left playing: a browser refuses to finish
   * it, which would stop the check.
   *
   * @param {string} selector
   * @returns {[Element, DOMRect][]}
   */
  const atRest = (selector) => {
    for (const element of document.querySelectorAll(selector)) {
      for (const playing of element.getAnimations()) {
        if (playing.effect?.getComputedTiming().endTime !== Infinity) {
          playing.finish();
        }
      }
    }
    return shown(selector);
  };

  // The shelf the game kept open, and its swatches where it shows them.
  /** @type {unknown} */
  const kept = Reflect.get(window, "keptShelf");
  if (
    typeof kept !== "object" ||
    kept === null ||
    typeof Reflect.get(kept, "tab") !== "string"
  ) {
    problems.push("Nothing said which shelf the page shows.");
  } else {
    const tab = String(Reflect.get(kept, "tab"));
    const open = document
      .querySelector('app-shelves .tab[aria-selected="true"]')
      ?.textContent.trim();
    if (open !== tab) {
      problems.push(
        `The shelves open ${open ?? "none"}, where the game kept ${tab}.`,
      );
    }
    if (
      Reflect.get(kept, "swatches") === true &&
      shown("app-shelves .swatch").length === 0
    ) {
      problems.push(`The ${tab} shelf shows no swatches.`);
    }
  }

  // The stage, where the well its placeholder lays out lies, which the
  // scene draws over: whole on its canvas and in the window, and clear of
  // the bar, the panel and the shelves.
  const well = document.querySelector("app-stage .well");
  const canvas = document.querySelector("app-stage fz-phaser-canvas canvas");
  if (!well || !(canvas instanceof HTMLCanvasElement)) {
    problems.push("Found no stage's canvas in app-stage.");
    return problems;
  }
  const stage = well.getBoundingClientRect();
  const drawn = canvas.getBoundingClientRect();
  if (
    Math.abs(canvas.width - drawn.width * devicePixelRatio) > 1 ||
    Math.abs(canvas.height - drawn.height * devicePixelRatio) > 1
  ) {
    problems.push(
      `The stage's canvas draws ${canvas.width} by ${canvas.height} pixels for ${drawn.width} by ${drawn.height} CSS px at ${devicePixelRatio}×.`,
    );
  }
  if (!inside(stage, new DOMRect(0, 0, innerWidth, innerHeight))) {
    problems.push(`The stage, ${said(stage)}, runs out of the window.`);
  }
  if (!inside(stage, drawn)) {
    problems.push(`The stage, ${said(stage)}, runs off its canvas.`);
  }
  if (stage.width < leastStage - 0.5 || stage.height < leastStage - 0.5) {
    problems.push(
      `The stage is ${stage.width} by ${stage.height} CSS px, under ${leastStage} a side.`,
    );
  }
  /** @type {[name: string, selector: string][]} */
  const others = [
    ["bar", "fz-game-bar"],
    ["panel", "app-panel"],
    ["shelves", "app-shelves"],
  ];
  for (const [name, selector] of others) {
    const other = document.querySelector(selector)?.getBoundingClientRect();
    if (other && overlaps(stage, other)) {
      problems.push(`The stage lies under the ${name}.`);
    }
  }
  for (const [corner, at] of shown("app-stage .corner")) {
    if (!inside(at, stage)) {
      problems.push(`The ${nameOf(corner)} button lies off the stage.`);
    }
  }
  // In a room, each spot's button on the stage too, as every button, a
  // finger's size.
  for (const [spot, at] of shown("app-stage .spot")) {
    if (!inside(at, stage)) {
      problems.push(`The button for "${nameOf(spot)}" lies off the stage.`);
    }
  }

  // The house card, where it is open: whole in the window, and each
  // place's tile whole on the cutaway and in the part of the card shown,
  // and so in the window too, its name's words not past it either side.
  const card = document.querySelector("app-house-card dialog[open] .card");
  if (card) {
    const cardAt = card.getBoundingClientRect();
    if (!inside(cardAt, new DOMRect(0, 0, innerWidth, innerHeight))) {
      problems.push(`The house card, ${said(cardAt)}, runs out of the window.`);
    }
    const house = card.querySelector(".house")?.getBoundingClientRect();
    const sewn = card.querySelector(".sewn")?.getBoundingClientRect();
    for (const place of card.querySelectorAll(".place")) {
      const at = place.getBoundingClientRect();
      const name = place.querySelector(".name");
      const words = name?.textContent.trim() ?? "";
      if ((house && !inside(at, house)) || (sewn && !inside(at, sewn))) {
        problems.push(
          `The ${words} tile, ${said(at)}, isn't whole on the card.`,
        );
      }
      const past = name && runPast(name);
      if (past) {
        problems.push(
          `The ${words} tile's name runs ${past.run.width} CSS px, past its ${past.box.width}.`,
        );
      }
    }
  }

  // A request in play: Done whole on the top panel, which may scroll the
  // request's words inside itself, never push Done off.
  const panel = document.querySelector("app-panel")?.getBoundingClientRect();
  for (const [done, at] of shown("app-panel .side .fz-button")) {
    if (panel && !inside(at, panel)) {
      problems.push(`${nameOf(done)}, ${said(at)}, lies off the top panel.`);
    }
  }

  // A place's words on the top panel, where they run, and its buttons: each
  // whole on the panel, and none over another.
  const acting = [
    ...shown("app-panel .acting > :is(.place, .name, .line)").map(
      ([words]) =>
        /** @type {[string, DOMRect]} */ ([
          `"${words.textContent.trim()}"`,
          wordsAt(words),
        ]),
    ),
    ...shown("app-panel .acting .actions .fz-button").map(
      ([button, at]) => /** @type {[string, DOMRect]} */ ([nameOf(button), at]),
    ),
  ];
  acting.forEach(([name, at], index) => {
    if (panel && !inside(at, panel)) {
      problems.push(`${name}, ${said(at)}, lies off the top panel.`);
    }
    for (const [other, otherAt] of acting.slice(index + 1)) {
      if (overlaps(at, otherAt)) {
        problems.push(
          `${name} and ${other} lie over one another on the top panel.`,
        );
      }
    }
  });

  // A visit's sheet, where one is open, the one it arrives with or the one
  // its Done brings: whole in the window, which it may scroll inside.
  for (const [, at] of atRest("dialog[open] .sheet")) {
    if (!inside(at, new DOMRect(0, 0, innerWidth, innerHeight))) {
      problems.push(`The visit's sheet, ${said(at)}, runs out of the window.`);
    }
  }

  // The front door's card, where it is open: whole in the window, which
  // it scrolls inside, never the page; and each visit's tile, 9 in a row as
  // the design's mock lays them, whole across the card, a finger's tap tall
  // and the least WCAG asks across.
  const leastVisitAcross = 24;
  const [door] = atRest("app-front-door dialog[open] .card");
  if (door) {
    const [, doorAt] = door;
    if (!inside(doorAt, new DOMRect(0, 0, innerWidth, innerHeight))) {
      problems.push(
        `The front door's card, ${said(doorAt)}, runs out of the window.`,
      );
    }
    for (const [visit, at] of shown("app-front-door dialog[open] .visit")) {
      if (at.left < doorAt.left - 0.5 || at.right > doorAt.right + 0.5) {
        problems.push(
          `The ${nameOf(visit)} tile, ${said(at)}, runs past the front door's card.`,
        );
      }
      if (at.width < leastVisitAcross - 0.5 || at.height < leastButton - 0.5) {
        problems.push(
          `The ${nameOf(visit)} tile is ${at.width} by ${at.height} CSS px, under ${leastVisitAcross} across or ${leastButton} down.`,
        );
      }
    }
  }

  // Looks and Your picture, where one is open: whole in the window, and
  // where what they hold runs taller than they stand, scrolling inside
  // themselves, never the page.
  /** @type {[name: string, selector: string][]} */
  const cards = [
    ["Looks", "app-looks dialog[open] .card"],
    ["Your picture", "app-your-picture dialog[open] .card"],
  ];
  for (const [name, selector] of cards) {
    for (const [card, at] of atRest(selector)) {
      if (!inside(at, new DOMRect(0, 0, innerWidth, innerHeight))) {
        problems.push(`${name}, ${said(at)}, runs out of the window.`);
      }
      const { overflowY } = getComputedStyle(card);
      if (
        card.scrollHeight > card.clientHeight &&
        overflowY !== "auto" &&
        overflowY !== "scroll"
      ) {
        problems.push(
          `${name} holds ${card.scrollHeight} CSS px in ${card.clientHeight}, and doesn't scroll inside itself.`,
        );
      }
    }
  }

  // Liana's welcome, where it is open: its card whole in the window, and
  // Liana over its top edge, taking a tap on her head and letting one over
  // the card through, and what it says scrolling inside its stitch where it
  // runs taller, never the page.
  const [welcome] = atRest("app-welcome dialog[open] .card");
  if (welcome) {
    const [card, at] = welcome;
    if (!inside(at, new DOMRect(0, 0, innerWidth, innerHeight))) {
      problems.push(`Liana's welcome, ${said(at)}, runs out of the window.`);
    }
    for (const [liana, lianaAt] of atRest("app-welcome dialog[open] .liana")) {
      if (!inside(lianaAt, new DOMRect(0, 0, innerWidth, innerHeight))) {
        problems.push(
          `Liana, ${said(lianaAt)}, runs out of the window over her welcome.`,
        );
      }
      // A tap on her head, over the card's top edge, lands on her, not on
      // the dialog beside the card, which a tap closes.
      const x = Math.round(lianaAt.left + lianaAt.width / 2);
      const y = Math.round(lianaAt.top + lianaAt.height * 0.3);
      const tapped = document.elementFromPoint(x, y);
      if (tapped === null || !liana.contains(tapped)) {
        problems.push(
          `A tap on Liana's head, at ${x}, ${y}, lands beside her welcome, which closes it.`,
        );
      }
      // One on her over the card passes through her to what scrolls under
      // her there.
      const overCard = Math.round(at.top + 10);
      const under = document.elementFromPoint(x, overCard);
      if (under !== null && liana.contains(under)) {
        problems.push(
          `Liana takes a tap at ${x}, ${overCard}, over her welcome, where what scrolls under her should.`,
        );
      }
    }
    const sewn = card.querySelector(".sewn");
    const { overflowY } = sewn ? getComputedStyle(sewn) : { overflowY: "" };
    if (
      sewn &&
      sewn.scrollHeight > sewn.clientHeight &&
      overflowY !== "auto" &&
      overflowY !== "scroll"
    ) {
      problems.push(
        `Liana's welcome holds ${sewn.scrollHeight} CSS px in ${sewn.clientHeight}, and doesn't scroll inside itself.`,
      );
    }
  }

  // A finger's sizes: every button, a swatch among them, but a page's
  // dots, as the arrows either side of them turn the pages, and the front
  // door's tiles, checked above; and the tiles and the tabs.
  for (const [button, at] of shown(
    "button:not(.dot):not(app-front-door .visit)",
  )) {
    if (at.width < leastButton - 0.5 || at.height < leastButton - 0.5) {
      problems.push(
        `The ${nameOf(button)} button is ${at.width} by ${at.height} CSS px, under ${leastButton} across or down.`,
      );
    }
  }
  const tiles = shown("app-shelves .tile");
  if (tiles.length === 0) problems.push("The shelf shows no tiles.");
  for (const [tile, at] of tiles) {
    if (at.width < leastTile - 0.5 || at.height < leastTile - 0.5) {
      problems.push(
        `The ${nameOf(tile)} tile is ${at.width} by ${at.height} CSS px, under ${leastTile} across or down.`,
      );
    }
  }
  const tabs = shown("app-shelves .tab");
  if (tabs.length === 0) problems.push("The shelves show no tabs.");
  for (const [tab, at] of tabs) {
    if (at.height < leastTab - 0.5) {
      problems.push(
        `The ${nameOf(tab)} tab is ${at.height} CSS px tall, under ${leastTab}.`,
      );
    }
    const word = tab.querySelector(".word");
    const past = word && runPast(word);
    if (past) {
      problems.push(
        `The ${nameOf(tab)} tab's word runs ${past.run.width} CSS px, past its ${past.box.width}.`,
      );
    }
  }

  // What the scene drew, which the canvas keeps, as the page was set up
  // to (`takeUp()`).
  const copy = document.createElement("canvas");
  copy.width = canvas.width;
  copy.height = canvas.height;
  const context = copy.getContext("2d");
  context?.drawImage(canvas, 0, 0);
  const pixels = context?.getImageData(0, 0, copy.width, copy.height).data;
  const scale = canvas.width / drawn.width;

  // The stage's corners drawn round, as its well rounds them: a sixth of
  // the way along the radius in from each corner lies past the curve, where
  // the canvas shows the page through it, and a stage drawn square its
  // backdrop. A corner off the canvas, said above, isn't looked at.
  const radius = parseFloat(getComputedStyle(well).borderTopLeftRadius) || 0;
  const inset = radius / 6;
  /** @type {readonly (readonly [name: string, x: number, y: number])[]} */
  const stageCorners = [
    ["top left", stage.left + inset, stage.top + inset],
    ["top right", stage.right - inset, stage.top + inset],
    ["bottom right", stage.right - inset, stage.bottom - inset],
    ["bottom left", stage.left + inset, stage.bottom - inset],
  ];
  if (radius > 0 && pixels) {
    for (const [name, x, y] of stageCorners) {
      const pixelX = Math.floor((x - drawn.left) * scale);
      const pixelY = Math.floor((y - drawn.top) * scale);
      const onCanvas =
        pixelX >= 0 &&
        pixelX < copy.width &&
        pixelY >= 0 &&
        pixelY < copy.height;
      if (onCanvas && pixels[(pixelY * copy.width + pixelX) * 4 + 3] !== 0) {
        problems.push(
          `The stage's ${name} corner is drawn square, where its well rounds it ${radius} CSS px.`,
        );
      }
    }
  }

  // The fuzzball's button over the fuzzball the scene drew: the color most
  // of the button's middle shows is the fur's, and the pixels of that
  // color on the canvas reach the button's edges and no further.
  const fuzzball = document.querySelector("app-stage .fuzzball");
  if (!fuzzball) {
    problems.push("Found no fuzzball's button.");
    return problems;
  }
  const button = fuzzball.getBoundingClientRect();
  // The button's middle, and half its radius, in the canvas's pixels.
  const middleX = (button.left + button.width / 2 - drawn.left) * scale;
  const middleY = (button.top + button.height / 2 - drawn.top) * scale;
  const reach = (button.width / 4) * scale;
  /** @type {Map<number, number>} */
  const counts = new Map();
  for (
    let y = Math.max(0, Math.floor(middleY - reach));
    y < Math.min(copy.height, Math.ceil(middleY + reach));
    y++
  ) {
    for (
      let x = Math.max(0, Math.floor(middleX - reach));
      x < Math.min(copy.width, Math.ceil(middleX + reach));
      x++
    ) {
      const i = (y * copy.width + x) * 4;
      if (
        !pixels ||
        pixels[i + 3] !== 255 ||
        (x + 0.5 - middleX) ** 2 + (y + 0.5 - middleY) ** 2 > reach ** 2
      ) {
        continue;
      }
      const color =
        ((pixels[i] ?? 0) << 16) |
        ((pixels[i + 1] ?? 0) << 8) |
        (pixels[i + 2] ?? 0);
      counts.set(color, (counts.get(color) ?? 0) + 1);
    }
  }
  const [fur] = [...counts].reduce(
    (most, each) => (each[1] > most[1] ? each : most),
    [-1, 0],
  );
  if (!pixels || fur < 0) {
    problems.push(
      "The stage's canvas shows nothing under the fuzzball's button.",
    );
    return problems;
  }
  /** @type {number[]} */
  const furChannels = [fur >> 16, (fur >> 8) & 255, fur & 255];
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let y = 0; y < copy.height; y++) {
    for (let x = 0; x < copy.width; x++) {
      const i = (y * copy.width + x) * 4;
      if (pixels[i + 3] !== 255) continue;
      const near = furChannels.every(
        (channel, c) => Math.abs((pixels[i + c] ?? 0) - channel) <= 12,
      );
      if (!near) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
  }
  const furAt = new DOMRect(
    drawn.left + left / scale,
    drawn.top + top / scale,
    (right - left) / scale,
    (bottom - top) / scale,
  );
  const slack = button.width * furSlack;
  if (
    Math.max(
      Math.abs(furAt.left - button.left),
      Math.abs(furAt.top - button.top),
      Math.abs(furAt.right - button.right),
      Math.abs(furAt.bottom - button.bottom),
    ) > slack
  ) {
    problems.push(
      `The fuzzball's button, ${said(button)}, lies off the fuzzball, whose fur is ${said(furAt)}.`,
    );
  }
  return problems;
}

/**
 * Keeps a game where the game keeps one, and says which shelf it shows for
 * the inspection to read, in the page before its own scripts; and has a
 * canvas drawn with WebGL keep what it drew, as the inspection reads the
 * stage's pixels after the frame. It is sent as its source, so it uses
 * nothing from this module.
 *
 * It presses each button it is given in turn, as a player would, each once
 * the page shows what it waits for, such as Done once the stage has drawn,
 * pressing the button it turns with while the button isn't there, and marks
 * the page's root `data-taken` once it has pressed the last, or at once
 * where it is given none.
 *
 * @param {Readonly<Record<string, string>>} stored Each entry storage keeps
 *   of the game, by its key, none for a new player's.
 * @param {Shelf} shelf
 * @param {readonly Press[]} [presses]
 */
export function takeUp(stored, shelf, presses = []) {
  for (const [key, value] of Object.entries(stored)) {
    localStorage.setItem(key, value);
  }
  Reflect.set(window, "keptShelf", shelf);
  let next = 0;
  const pressing = setInterval(() => {
    const press = presses[next];
    if (press === undefined) {
      clearInterval(pressing);
      document.documentElement.toggleAttribute("data-taken", true);
      return;
    }
    const button = document.querySelector(press.button);
    if (
      button instanceof HTMLElement &&
      document.querySelector(press.once ?? press.button) !== null
    ) {
      button.click();
      next++;
    } else if (button === null && press.turn !== undefined) {
      const turn = document.querySelector(press.turn);
      if (turn instanceof HTMLElement) turn.click();
    }
  }, 100);
  const { getContext } = HTMLCanvasElement.prototype;
  /**
   * Returns a canvas's context, a WebGL one keeping what it drew.
   *
   * @this {HTMLCanvasElement}
   * @param {string} type
   * @param {unknown} [options]
   * @returns {RenderingContext | null}
   */
  function keeping(type, options) {
    const kept =
      type === "webgl" || type === "webgl2"
        ? {
            ...(typeof options === "object" ? options : {}),
            preserveDrawingBuffer: true,
          }
        : options;
    return getContext.call(this, type, kept);
  }
  Reflect.set(HTMLCanvasElement.prototype, "getContext", keeping);
}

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
 * Checks the layout at each shape and turn as a new player's game begins, at
 * Liana's welcome, and beside them again over the dressed fuzzball kept, in
 * the parlor, at the house card, with a request in play, at its result, at
 * the front door and with a guest in its room; and at a desk's height, a
 * phone's and a phone's on its side at Looks with 24 looks kept and at Your
 * picture; and returns what is wrong, each later pass's shapes named for it.
 * It keeps the game first, so one that can't be kept fails the check
 * before Chrome opens a page.
 *
 * @param {DevToolsConnection} devtools
 * @param {string} url
 * @returns {Promise<LayoutProblem[]>}
 */
async function checkEach(devtools, url) {
  const keep = await loadKeptGame();
  const dressed = storedGame(keep, DRESSED);
  const inParlor = storedGame(keep, IN_PARLOR);
  const atHouse = storedGame(keep, AT_HOUSE);
  const inRequest = { ...storedGame(keep, IN_REQUEST), ...LESS_MOTION };
  const beanieOn = { ...storedGame(keep, BEANIE_ON), ...LESS_MOTION };
  const atFrontDoor = storedGame(keep, AT_FRONT_DOOR);
  const inGuest = storedGame(keep, IN_GUEST);
  const albumFull = storedGame(keep, ALBUM_FULL);
  // Less motion, so no frame of the flash is left on the stage as the
  // inspection reads it in a Chrome whose frames come slowly.
  const pictured = { ...dressed, ...LESS_MOTION };
  /**
   * Returns the check of a page that takes up what storage keeps.
   *
   * @param {Readonly<Record<string, string>>} stored
   * @param {Shelf} shelf
   * @param {readonly Press[]} presses The buttons the page presses, in
   *   turn.
   * @param {string} [ready] What the page shows once it has pressed them
   *   and is ready to check, the stage drawn unless said.
   * @returns {LayoutCheck<Parameters<typeof takeUp>>}
   */
  const takingUp = (stored, shelf, presses, ready = PHASER_CANVAS_READY) => ({
    url,
    ready: presses.length === 0 ? ready : `${PRESSED} ${ready}`,
    readyTimeoutMs: READY_TIMEOUT_MS,
    inspect: inspectPage,
    before: { run: takeUp, args: [stored, shelf, presses] },
  });
  const hats = { tab: "Hats", swatches: false };
  /**
   * Returns what is wrong at each shape and through each turn.
   *
   * @param {LayoutCheck<Parameters<typeof takeUp>>} check
   * @returns {Promise<LayoutProblem[]>}
   */
  const everywhere = async (check) =>
    (
      await whenAllSettle([
        checkShapes(devtools, check, LAYOUT_SHAPES),
        checkTurns(devtools, check, LAYOUT_TURNS),
      ])
    ).flat();
  /** What the page shows once a visit in play is said on the top panel, with Done, and the stage has drawn. */
  const visitShown = `body:has(${PHASER_CANVAS_READY}):has(${DONE_BUTTON})`;
  /**
   * Returns a press of a button once the stage has drawn: Done, Looks or
   * Picture.
   *
   * @param {string} button
   * @returns {Press}
   */
  const once = (button) => ({ button, once: PHASER_CANVAS_READY });
  const clingers = { tab: "Clingers", swatches: true };
  const [
    begun,
    kept,
    room,
    house,
    request,
    result,
    door,
    guest,
    looks,
    picture,
  ] = await whenAllSettle([
    everywhere(
      takingUp(
        LESS_MOTION,
        hats,
        [],
        `body:has(${PHASER_CANVAS_READY}):has(${WELCOME_SHOWN})`,
      ),
    ),
    everywhere(takingUp(dressed, clingers, DRESSED.presses)),
    everywhere(
      takingUp(
        inParlor,
        { tab: "Furniture", swatches: true },
        IN_PARLOR.presses,
      ),
    ),
    everywhere(
      takingUp(
        atHouse,
        hats,
        AT_HOUSE.presses,
        `body:has(${PHASER_CANVAS_READY}):has(${HOUSE_CARD_OPEN} .place)`,
      ),
    ),
    everywhere(takingUp(inRequest, hats, IN_REQUEST.presses, visitShown)),
    everywhere(
      takingUp(
        beanieOn,
        hats,
        [...BEANIE_ON.presses, once(DONE_BUTTON)],
        `body:has(${PHASER_CANVAS_READY}):has(${RESULT_SHOWN})`,
      ),
    ),
    everywhere(
      takingUp(
        atFrontDoor,
        hats,
        AT_FRONT_DOOR.presses,
        `body:has(${PHASER_CANVAS_READY}):has(${FRONT_DOOR_OPEN} .visit)`,
      ),
    ),
    everywhere(
      takingUp(
        inGuest,
        { tab: "Rug", swatches: true },
        IN_GUEST.presses,
        visitShown,
      ),
    ),
    checkShapes(
      devtools,
      takingUp(
        albumFull,
        hats,
        [...ALBUM_FULL.presses, once(LOOKS_BUTTON)],
        `body:has(${PHASER_CANVAS_READY}):has(${LOOKS_SHOWN})`,
      ),
      CARD_SHAPES,
    ),
    checkShapes(
      devtools,
      takingUp(
        pictured,
        clingers,
        [...DRESSED.presses, once(PICTURE_BUTTON)],
        `body:has(${PHASER_CANVAS_READY}):has(${PICTURE_SHOWN})`,
      ),
      CARD_SHAPES,
    ),
  ]);
  return [
    ...begun,
    ...namedFor(kept, "dressed"),
    ...namedFor(room, "in the parlor"),
    ...namedFor(house, "at the house card"),
    ...namedFor(request, "with a request in play"),
    ...namedFor(result, "at the request's result"),
    ...namedFor(door, "at the front door"),
    ...namedFor(guest, "with a guest in its room"),
    ...namedFor(looks, "at Looks, 24 kept"),
    ...namedFor(picture, "at Your picture"),
  ];
}

/**
 * What checks the layout: the stage, the fuzzball's button and the
 * shelves at each shape and turn, as a new player's game begins at Liana's
 * welcome, over a dressed fuzzball kept, in the parlor, at the house card,
 * with a request in play, at its result, at the front door and with a
 * guest in its room;
 * and at a desk's height, a phone's and a phone's on its side, at Looks
 * with 24 looks kept and at Your picture.
 *
 * @type {LayoutScript}
 */
const LAYOUT_SCRIPT = {
  game: "Liana's House of Loom",
  root: ROOT,
  check: checkEach,
  holds: `at each shape and turn, as a game begins at Liana's welcome, dressed, in the parlor, at the house card, with a request in play, at its result, at the front door and with a guest in its room: ${[...LAYOUT_SHAPES, ...LAYOUT_TURNS].map(({ name }) => name).join(", ")}; and at Looks with 24 kept and at Your picture: ${CARD_SHAPES.map(({ name }) => name).join(", ")}`,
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
