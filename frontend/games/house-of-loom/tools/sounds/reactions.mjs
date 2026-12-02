// The fuzzball's reactions and the wish ladder: a small hop landed, each of
// a request's 3 wishes granted on its bell up the ladder (C5, E5, G5), a
// granted wish undone, a thing the fuzzball does not like, and all 3
// granted.

import { fade, glide, mix, osc, pitch } from "@fz/dev/synth";
import {
  enveloped,
  highBell,
  laid,
  pat,
  pip,
  softBell,
  swelled,
  tremolo,
} from "./voices.mjs";

/** @import { Recipe } from "../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/**
 * Returns a low, rounded bump at a pitch, in Hz, whose second and third
 * harmonics carry it on a speaker too small for the note itself.
 *
 * @param {number} freq
 * @param {number} seconds
 * @returns {Signal}
 */
function bump(freq, seconds) {
  const harmonics = [0.7, 1, 0.5].map((level, i) => {
    const note = freq * (i + 1);
    const droop = glide(note * 1.06, note, seconds * 0.5, seconds);
    return { x: osc("sine", droop, seconds), gain: level };
  });
  return enveloped(mix(harmonics), {
    attack: 0.01,
    decay: seconds * 0.4,
    sustain: 0.5,
    release: seconds * 0.45,
  });
}

/**
 * Returns the recipe of a wish granted: one soft bell's note, its tail
 * faded, in more of the room than most.
 *
 * @param {string} name
 * @param {string} note
 * @param {number} rms
 * @returns {Recipe}
 */
function wish(name, note, rms) {
  return {
    name,
    seconds: 0.6,
    rms,
    room: 1.4,
    make: () => fade(softBell(pitch(note), 0.59), 0, 0.25),
  };
}

/**
 * The reactions' and the wish ladder's recipes, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  // One soft pat, settling on E4.
  { name: "hop", seconds: 0.06, rms: -20, make: () => pat(pitch("E4"), 49) },
  wish("wish-1", "C5", -21.5),
  wish("wish-2", "E5", -22),
  wish("wish-3", "G5", -22.5),
  // Two soft notes falling from G4 to E4.
  {
    name: "wish-off",
    seconds: 0.165,
    rms: -21.5,
    make: () =>
      laid(0.155, [
        pip(pitch("G4"), 0.08),
        { x: pip(pitch("E4"), 0.08), at: 0.072, gain: 0.9 },
      ]),
  },
  // Two low muted bumps, A3 then G3, in less of the room than most.
  {
    name: "dislike",
    seconds: 0.19,
    rms: -22,
    room: 0.6,
    make: () =>
      laid(0.185, [
        bump(pitch("A3"), 0.09),
        { x: bump(pitch("G3"), 0.09), at: 0.094, gain: 0.95 },
      ]),
  },
  // A quick run of bells up C5, E5 and G5 to C6, with a little shimmer on
  // G6 and C7.
  {
    name: "perfect",
    seconds: 0.62,
    rms: -17,
    room: 1.4,
    make: () => {
      const glint = mix([
        osc("sine", pitch("G6"), 0.36),
        { x: osc("sine", pitch("C7"), 0.36), gain: 0.7 },
      ]);
      const run = ["C5", "E5", "G5"].map((note, i) => ({
        x: softBell(pitch(note), 0.45),
        at: 0.07 * i,
        gain: 0.75,
      }));
      return fade(
        laid(0.62, [
          ...run,
          { x: highBell(pitch("C6"), 0.4), at: 0.21, gain: 0.9 },
          {
            x: tremolo(swelled(glint, 0.06, 0.25), 0.8, 17),
            at: 0.24,
            gain: 0.1,
          },
        ]),
        0,
        0.2,
      );
    },
  },
];
