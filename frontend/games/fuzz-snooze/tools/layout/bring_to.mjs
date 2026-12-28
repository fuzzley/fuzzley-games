// Brings a page to how it is to stand before the layout check inspects it.

import { dispatchPhaserKey } from "@fz/dev/layout";

/** @import { Most, Stand } from "./inspect_page.mjs" */

/**
 * Names something a pass presses, as a player would: a button on the card
 * over the sky, by its words, or Space, held from then on.
 *
 * @typedef {"Play" | "Resume" | "How to play" | "Space"} Press
 */

/**
 * Keeps what a page's storage holds and says how the page is to stand and the
 * most it ever shows, for the inspection to read, in the page before its own
 * scripts; then, once the sky is drawn, makes each press in turn as the page
 * comes to take it. It is sent as its source with `dispatchPhaserKey()`, so
 * it uses nothing else from this module.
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
   * shows, and Space once the line asks for the next move, which it makes.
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
    const button = [...document.querySelectorAll("app-board-card button")].find(
      (each) => each.textContent.trim() === press,
    );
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
