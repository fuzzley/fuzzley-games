// The interface's sounds: a shelf changed and its next page, a button on a
// card, undo, everything coming off, and a thing picked up to drag and let
// go away from the fuzzball.

import { glide, osc, pitch } from "@fz/dev/synth";
import { laid, pip, puff, swelled, swish, tick } from "./voices.mjs";

/** @import { Recipe } from "../build-sounds.mjs" */

/**
 * The interface's recipes, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  // A felt tick on A5, more breath than note.
  {
    name: "tab",
    seconds: 0.055,
    rms: -23,
    make: () => tick(pitch("A5"), 0.04, 0.6, 124),
  },
  // A lower, rounder tick on C5.
  {
    name: "button",
    seconds: 0.07,
    rms: -22,
    make: () => tick(pitch("C5"), 0.055, 0.35, 12),
  },
  // A light swish, rising.
  {
    name: "page",
    seconds: 0.09,
    rms: -24.8,
    make: () => swish(900, 2400, 0.08, 1.2, 0.4, 13),
  },
  // A quick fall from E5 to C5.
  {
    name: "undo",
    seconds: 0.125,
    rms: -22,
    make: () =>
      laid(0.115, [
        pip(pitch("E5"), 0.06),
        { x: pip(pitch("C5"), 0.06), at: 0.052, gain: 0.9 },
      ]),
  },
  // A downward sweep over a note sliding from A5 to A4, and a puff of
  // fluff.
  {
    name: "restart",
    seconds: 0.28,
    rms: -24,
    make: () => {
      const fall = glide(pitch("A5"), pitch("A4"), 0.2, 0.22);
      return laid(0.27, [
        { x: swish(2400, 500, 0.23, 1, 0.25, 63), gain: 0.8 },
        { x: swelled(osc("sine", fall, 0.22), 0.02, 0.12), gain: 0.35 },
        { x: puff(0.14, 64), at: 0.12, gain: 0.6 },
      ]);
    },
  },
  // A tiny blip rising from C5 to G5.
  {
    name: "lift",
    seconds: 0.06,
    rms: -21.5,
    make: () => {
      const rise = glide(pitch("C5"), pitch("G5"), 0.035, 0.05);
      return swelled(osc("sine", rise, 0.05), 0.006, 0.03);
    },
  },
  // A soft "fft", falling.
  {
    name: "miss",
    seconds: 0.1,
    rms: -24.9,
    make: () => swish(2000, 1000, 0.085, 1, 0.12, 152),
  },
];
