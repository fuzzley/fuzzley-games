// The sounds of a spark and of what it meets in the flock: a sleeper woken,
// on each note a run of wakes climbs, and a deep sleeper stirring.

import { degree } from "@fz/dev/synth";

/** @import { Recipe } from "./voices.mjs" */

/** How many notes a run of wakes climbs, a step of the house's key each, from C5. */
const WAKES = 8;

/**
 * Returns a wake: a soft chirp that slides up to its note and holds it, an
 * octave of air above it, with a puff of fur as it starts.
 *
 * Each note is a recipe of its own, as one raised in pitch would be shorter
 * too.
 *
 * @param {number} step Its note, a step of the key from 0.
 * @returns {Recipe}
 */
function wake(step) {
  const note = degree(step);
  return {
    name: `wake-${String(step + 1)}`,
    tones: [
      { seconds: 0.09, from: note * 0.72, to: note, gain: 0.5, curve: 1.6 },
      { at: 0.06, seconds: 0.17, from: note, gain: 0.42, curve: 2.4 },
      {
        at: 0.06,
        seconds: 0.12,
        from: note * 2,
        wave: "tri",
        gain: 0.1,
        curve: 3,
      },
    ],
    hisses: [
      {
        seconds: 0.05,
        from: 2600,
        to: 3600,
        narrow: 2,
        gain: 0.32,
        curve: 3,
        seed: 1961 + 977 * step,
      },
    ],
    gain: 0.6,
  };
}

/**
 * The recipes of a spark and what it meets, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  {
    name: "spark",
    tones: [{ seconds: 0.055, from: 950, to: 1900, gain: 0.5, curve: 2.6 }],
    hisses: [
      {
        seconds: 0.03,
        from: 3200,
        narrow: 2.5,
        gain: 0.3,
        curve: 3,
        seed: 984,
      },
    ],
    gain: 0.3,
  },
  ...Array.from({ length: WAKES }, (_, step) => wake(step)),
  {
    name: "stir",
    tones: [
      {
        seconds: 0.14,
        from: 415,
        to: 330,
        wave: "tri",
        gain: 0.5,
        attack: 0.015,
        curve: 1.6,
        wobble: { rate: 14, by: 0.03 },
      },
    ],
    soften: 2200,
    gain: 0.6,
  },
];
