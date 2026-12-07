// Node-side scenario passes for Liana's House of Loom's layout check:
// builds each stored game state, drives Chrome across LAYOUT_SHAPES,
// LAYOUT_TURNS, and CARD_SHAPES, and labels any problems by pass.

import {
  PHASER_CANVAS_READY,
  checkLayout as checkShapes,
  checkTurns,
  whenAllSettle,
} from "@fz/dev/layout";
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
} from "../stored_game.mjs";
import { inspectPage } from "./inspect_page.mjs";
import { CARD_SHAPES, LAYOUT_SHAPES, LAYOUT_TURNS } from "./shapes.mjs";
import {
  DONE_BUTTON,
  FRONT_DOOR_OPEN,
  HOUSE_CARD_OPEN,
  LESS_MOTION,
  LOOKS_BUTTON,
  LOOKS_SHOWN,
  PICTURE_BUTTON,
  PICTURE_SHOWN,
  PRESSED,
  READY_TIMEOUT_MS,
  RESULT_SHOWN,
  WELCOME_SHOWN,
  takeUp,
} from "./take_up.mjs";

/** @import { DevToolsConnection } from "@fz/dev/chrome" */
/** @import { LayoutCheck, LayoutProblem } from "@fz/dev/layout" */
/** @import { Press } from "../stored_game.mjs" */
/** @import { Shelf } from "./take_up.mjs" */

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
export async function checkEach(devtools, url) {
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
