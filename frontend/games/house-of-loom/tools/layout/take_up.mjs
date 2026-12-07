// Page bootstrap (`takeUp`), storage settings, and readiness selectors shared
// by the layout check passes and screenshot capture script.

import { versionedJson } from "@fz/dev/script";

/** @import { Press } from "../stored_game.mjs" */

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
export const READY_TIMEOUT_MS = 20_000;

/**
 * Matches the page once it has pressed every button it was given, and
 * neither Liana's welcome nor a visit's arrival, which a press closed, is
 * open still, as one closing is for a moment.
 */
export const PRESSED =
  "html[data-taken]:not(:has(app-welcome dialog[open], app-visit-arrival-sheet dialog[open]))";

/** Matches the house card once it has loaded and opened, which Just play opens; its places show once the view's parts have arrived. */
export const HOUSE_CARD_OPEN = "app-house-card dialog[open]";

/** Matches the front door's card once its chunk has loaded and it has opened, which Grant wishes opens. */
export const FRONT_DOOR_OPEN = "app-front-door dialog[open]";

/** Matches a request's result once Done has raised it, its stars lit and its gift off the loom. */
export const RESULT_SHOWN = "app-visit-result-sheet dialog[open] .gift-name";

/** Matches the top panel's Looks, the dressing room's one secondary button. */
export const LOOKS_BUTTON = "app-panel .actions .fz-button-secondary";

/** Matches the top panel's Picture, its main button. */
export const PICTURE_BUTTON = "app-panel .actions .fz-button-primary";

/** Matches Done, on the top panel while a visit is in play. */
export const DONE_BUTTON = "app-panel .side .fz-button-primary";

/** Matches Looks once its chunk has loaded and it has opened, the picture of the 24th look kept, after Keep this look, drawn. */
export const LOOKS_SHOWN = "app-looks dialog[open] li:nth-child(25) img";

/** Matches Your picture once it has opened, its print showing the picture painted, which takes the room of its square before it loads. */
export const PICTURE_SHOWN = "app-your-picture dialog[open] .print img";

/** Matches Liana's welcome once its chunk has loaded and it has opened over a new player's game, Liana drawn over it once the view's parts have arrived. */
export const WELCOME_SHOWN = "app-welcome dialog[open] .liana img";

/**
 * The settings, Less motion on, as storage keeps them for the checks of
 * Liana's welcome, whose card rises and whose choices pop in, of a request
 * begun, whose visitor hops in once Start is pressed, and of its result.
 *
 * The visitor's hops, and Done's jump under the result, play on as the
 * page is checked, and in a Chrome whose frames come slowly, as CI's
 * software WebGL does while other checks run, the fuzzball is still in the
 * air, off its button. The key and the version are copies of `SETTINGS_KEY`
 * and `SETTINGS_VERSION` in `src/app/play/settings.service.ts`, the shell's,
 * which the scripts can't import; the shell drops settings stored under
 * another version.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const LESS_MOTION = {
  "house-of-loom-settings": versionedJson(1, { lessMotion: true }),
};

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
