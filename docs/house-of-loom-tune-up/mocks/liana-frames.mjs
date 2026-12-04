#!/usr/bin/env node
/**
 * Draws Liana's frames for the house card's mock of her moving: her mark at
 * rest with her eyes open, blinking, and each frame of a wobble, gentle and
 * lively, from the design's own drawing of her.
 *
 *   node docs/house-of-loom-tune-up/mocks/liana-frames.mjs > frames.json
 *
 * It prints one JSON object: `rest` and `blink`, each an SVG, and `gentle`
 * and `lively`, each a list of SVGs, one a frame at `FPS`.
 */
import { svg } from "../../archive/fuzz-dress-up/art/kit.mjs";
import { lianaMark } from "../../archive/fuzz-dress-up/art/liana.mjs";
import { PALETTES } from "../../archive/fuzz-dress-up/art/palette.mjs";

/** @import { LianaPose } from "../../archive/fuzz-dress-up/art/liana.mjs" */

/** How many frames a second a wobble is drawn at. */
export const FPS = 30;

/** Half the side of the square her mark fills, as the house card's picture of her does. */
const HALF = 128;

/** Half the side of the square a frame shows, wider than her mark, so a braid swung out isn't cut off. */
const VIEW = 150;

/**
 * @typedef {object} Wobble How a wobble moves her.
 * @property {number} ms How long it lasts.
 * @property {number} tilt The most she leans, in degrees.
 * @property {number} sway The most her braids swing, in degrees.
 * @property {number} squash How far she squashes at the start, as a share.
 * @property {number} lift How high she hops at the start, in units.
 */

/** @type {Record<"gentle" | "lively", Wobble>} */
export const WOBBLES = {
  gentle: { ms: 900, tilt: 5, sway: 9, squash: 0.03, lift: 0 },
  lively: { ms: 1100, tilt: 9, sway: 16, squash: 0.06, lift: 10 },
};

/**
 * Returns her pose a share of the way through a wobble: she leans one way
 * and the other, less each time, her braids swinging a beat behind her, and
 * she squashes, and hops where the wobble lifts her, as it begins.
 *
 * @param {Wobble} wobble
 * @param {number} t From 0 to 1.
 * @returns {LianaPose}
 */
export function wobblePose(wobble, t) {
  const turns = 2.2 * 2 * Math.PI;
  const tilt = wobble.tilt * Math.exp(-3.2 * t) * Math.sin(turns * t);
  const sway = wobble.sway * Math.exp(-2.6 * t) * Math.sin(turns * t - 0.9);
  const squash = 1 - wobble.squash * Math.exp(-5 * t) * Math.cos(turns * 2 * t);
  const lift = t < 0.22 ? wobble.lift * Math.sin((Math.PI * t) / 0.22) : 0;
  return { tilt, sway, squash, lift };
}

/**
 * Returns her mark as an SVG, in the house card's square, making a face in
 * a pose.
 *
 * @param {"rest" | "blink"} face
 * @param {LianaPose} [pose]
 * @returns {string}
 */
function frame(face, pose = {}) {
  const inner = lianaMark(PALETTES.felt, 0, 0, HALF, face, pose);
  return svg(
    2 * VIEW,
    2 * VIEW,
    inner,
    `${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`,
  );
}

/**
 * Returns every frame of a wobble.
 *
 * @param {Wobble} wobble
 * @returns {string[]}
 */
function framesOf(wobble) {
  const count = Math.round((wobble.ms / 1000) * FPS);
  return Array.from({ length: count + 1 }, (_, i) =>
    frame("rest", wobblePose(wobble, i / count)),
  );
}

if (import.meta.main) {
  process.stdout.write(
    JSON.stringify({
      rest: frame("rest"),
      blink: frame("blink"),
      gentle: framesOf(WOBBLES.gentle),
      lively: framesOf(WOBBLES.lively),
    }),
  );
}
