// A request's sounds, from the door to the goodbye: a visitor arriving at
// the shop door's bell and hopping in, the look shown off, the result
// card's stars lit up C6, E6 and G6, or not earned, a thank-you gift
// opening, and the visitor hopping off.

import { fade, pitch } from "@fz/dev/synth";
import {
  bell,
  crackle,
  highBell,
  laid,
  pat,
  puff,
  softBell,
  swelled,
  swish,
  thud,
  tick,
  tremolo,
} from "./voices.mjs";

/** @import { Recipe } from "../build-sounds.mjs" */
/** @import { Partial } from "./voices.mjs" */

/**
 * A shop door's bell: a pair of partials a little apart, which beat, over
 * a bell's uneven ones.
 *
 * @type {readonly Partial[]}
 */
const DOOR_BELL = [
  { ratio: 1, gain: 1, decay: 1 },
  { ratio: 1.005, gain: 0.5, decay: 1 },
  { ratio: 2, gain: 0.45, decay: 0.7 },
  { ratio: 2.76, gain: 0.3, decay: 0.5 },
  { ratio: 4.07, gain: 0.18, decay: 0.3 },
  { ratio: 5.4, gain: 0.1, decay: 0.2 },
];

/**
 * The soft bell's partials, left to ring on for longer, as a chord's do.
 *
 * @type {readonly Partial[]}
 */
const RINGING_BELL = [
  { ratio: 1, gain: 1, decay: 2.6 },
  { ratio: 2, gain: 0.28, decay: 1.2 },
  { ratio: 3, gain: 0.1, decay: 0.5 },
  { ratio: 4.2, gain: 0.05, decay: 0.25 },
];

/**
 * Returns the recipe of a star lit on the result card: one high bell's
 * note, its tail faded, in more of the room than most.
 *
 * @param {string} name
 * @param {string} note
 * @param {number} rms
 * @returns {Recipe}
 */
function star(name, note, rms) {
  return {
    name,
    seconds: 0.3,
    rms,
    room: 1.4,
    make: () => fade(highBell(pitch(note), 0.29), 0, 0.12),
  };
}

/**
 * The requests' recipes, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  // A shop door's bell, G5 then E5, in more of the room than most.
  {
    name: "bell",
    seconds: 0.7,
    rms: -21.5,
    room: 1.4,
    make: () =>
      fade(
        laid(0.7, [
          bell(pitch("G5"), 0.6, DOOR_BELL, 0.003),
          {
            x: bell(pitch("E5"), 0.44, DOOR_BELL, 0.003),
            at: 0.26,
            gain: 0.85,
          },
        ]),
        0,
        0.2,
      ),
  },
  // Three soft pats up E4, G4 and A4, each quicker and quieter.
  {
    name: "hello",
    seconds: 0.4,
    rms: -24.8,
    make: () =>
      laid(0.39, [
        pat(pitch("E4"), 751),
        { x: pat(pitch("G4"), 752), at: 0.15, gain: 0.8 },
        { x: pat(pitch("A4"), 753), at: 0.26, gain: 0.62 },
      ]),
  },
  // A flutter of soft ticks, then a C major chord of bells with a puff of
  // fluff, in more of the room than most.
  {
    name: "ta-da",
    seconds: 0.92,
    rms: -16,
    room: 1.4,
    make: () => {
      const flutter = Array.from({ length: 13 }, (_, i) => ({
        x: tick(pitch(i % 2 === 0 ? "G5" : "A5"), 0.02, 0.6, 60 + i),
        at: 0.022 * i,
        gain: 0.4 + 0.04 * i,
      }));
      const chord = ["C5", "E5", "G5"].map((note, i) => ({
        x: bell(pitch(note), 0.6, RINGING_BELL, 0.005),
        at: 0.3 + 0.008 * i,
        gain: 0.6,
      }));
      return fade(
        laid(0.92, [
          ...flutter,
          ...chord,
          { x: highBell(pitch("C6"), 0.55), at: 0.324, gain: 0.35 },
          { x: puff(0.16, 59), at: 0.3, gain: 0.35 },
        ]),
        0,
        0.2,
      );
    },
  },
  star("star-1", "C6", -19),
  star("star-2", "E6", -18.5),
  star("star-3", "G6", -18),
  // A dull, soft "tup", in less of the room than most.
  {
    name: "no-star",
    seconds: 0.08,
    rms: -21.5,
    room: 0.5,
    make: () => thud(pitch("G4"), pitch("C4"), 0.07, 0.25, 54),
  },
  // A rustle of paper, then G5, C6 and E6.
  {
    name: "gift",
    seconds: 0.7,
    rms: -18,
    room: 1.3,
    make: () =>
      fade(
        laid(0.7, [
          { x: swelled(crackle(0.32, 38, 1, 55), 0.05, 0.1), gain: 0.9 },
          {
            x: tremolo(swish(1600, 2400, 0.32, 0.8, 0.4, 56), 0.7, 23),
            gain: 0.35,
          },
          { x: softBell(pitch("G5"), 0.3), at: 0.34, gain: 0.7 },
          { x: highBell(pitch("C6"), 0.26), at: 0.43, gain: 0.8 },
          { x: highBell(pitch("E6"), 0.18), at: 0.52, gain: 0.9 },
        ]),
        0,
        0.15,
      ),
  },
  // Three soft pats down A4, G4 and E4.
  {
    name: "goodbye",
    seconds: 0.4,
    rms: -24.8,
    make: () =>
      laid(0.39, [
        pat(pitch("A4"), 457),
        { x: pat(pitch("G4"), 458), at: 0.14, gain: 0.8 },
        { x: pat(pitch("E4"), 459), at: 0.28, gain: 0.6 },
      ]),
  },
];
