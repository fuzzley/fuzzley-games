// The sounds of a row clearing, the design's recipes on the house's synth:
// the bells of 1 to 4 rows cleared at once, each longer and louder than the
// one before, the static running along a full row, each fuzzball's hop, and
// a fall filling another row.

import { gain, mix } from "@fz/dev/synth";
import {
  air,
  bell,
  crackles,
  envelope,
  glideThrough,
  keyNote,
  mixAtLeast,
  room,
  tone,
  tremolo,
} from "./voices.mjs";

/** @import { Signal } from "@fz/dev/synth" */
/** @import { Recipe } from "../build-sounds.mjs" */

/**
 * Returns the bell for one row cleared: C5.
 *
 * @returns {Signal}
 */
function rowOne() {
  return room(bell(keyNote("C5"), 0.55, { ring: 0.75 }), {
    mix: 0.18,
    decay: 0.45,
    tail: 0.08,
  });
}

/**
 * Returns the bells for two rows cleared at once: C5 and E5.
 *
 * @returns {Signal}
 */
function rowTwo() {
  const out = mix([
    bell(keyNote("C5"), 0.62, { ring: 0.85 }),
    { x: bell(keyNote("E5"), 0.59, { ring: 0.8 }), at: 0.03, gain: 0.85 },
  ]);
  return room(out, { mix: 0.18, decay: 0.5, tail: 0.08 });
}

/**
 * Returns the bells for three rows cleared at once: C5, E5 and G5.
 *
 * @returns {Signal}
 */
function rowThree() {
  const out = mix([
    bell(keyNote("C5"), 0.7, { ring: 0.95 }),
    { x: bell(keyNote("E5"), 0.67, { ring: 0.9 }), at: 0.03, gain: 0.85 },
    { x: bell(keyNote("G5"), 0.64, { ring: 0.85 }), at: 0.06, gain: 0.75 },
  ]);
  return room(out, { mix: 0.2, decay: 0.5, tail: 0.08 });
}

/**
 * Returns the big bells for four rows cleared at once: C5, E5, G5 and C6
 * strummed, with a little shimmer over them.
 *
 * @returns {Signal}
 */
function rowFour() {
  const shimmer = mix([
    tremolo(
      tone(0.7, keyNote("G6"), 0.1, { attack: 0.12, decay: 0.7, release: 0.1 }),
      7,
      0.6,
    ),
    {
      x: tremolo(
        tone(0.65, keyNote("C7"), 0.05, {
          attack: 0.12,
          decay: 0.6,
          release: 0.1,
        }),
        9,
        0.6,
        0.3,
      ),
      at: 0.05,
      gain: 0.7,
    },
  ]);
  const out = mix([
    bell(keyNote("C5"), 0.85, { ring: 1.1 }),
    { x: bell(keyNote("E5"), 0.8, { ring: 1.05 }), at: 0.05, gain: 0.85 },
    { x: bell(keyNote("G5"), 0.75, { ring: 1 }), at: 0.1, gain: 0.75 },
    { x: bell(keyNote("C6"), 0.75, { ring: 1 }), at: 0.15, gain: 0.7 },
    { x: shimmer, at: 0.17, gain: 0.12 },
  ]);
  return room(out, { mix: 0.22, decay: 0.6, tail: 0.1 });
}

/**
 * Returns static running along a row from wall to wall: sparse soft
 * crackles that climb a little.
 *
 * @returns {Signal}
 */
function crackle() {
  const seconds = 0.27;
  const lead = gain(
    mixAtLeast(seconds, [
      { x: crackles(0.25, 8, [1300, 2100], 17), at: 0.008 },
    ]),
    envelope(seconds, { attack: 0.015, release: 0.02 }),
  );
  return room(lead, { mix: 0.15, decay: 0.12, tail: 0.02 });
}

/**
 * Returns the small rising "bip" of a fuzzball frizzing up and hopping off:
 * D5 up to D6.
 *
 * @returns {Signal}
 */
function hop() {
  const seconds = 0.05;
  const path = glideThrough(
    seconds,
    [
      [0, keyNote("D5")],
      [0.04, keyNote("D6")],
    ],
    "out",
  );
  return tone(seconds, path, 0.35, {
    attack: 0.005,
    decay: 0.05,
    release: 0.01,
  });
}

/**
 * Returns the light upward "whee" of a fall filling another row: C5 up to
 * G6 over a breeze.
 *
 * @returns {Signal}
 */
function chain() {
  const seconds = 0.2;
  const path = glideThrough(
    seconds,
    [
      [0, keyNote("C5")],
      [0.17, keyNote("G6")],
    ],
    "in",
  );
  const whee = tone(seconds, path, 0.3, {
    attack: 0.02,
    hold: 0.08,
    decay: 0.2,
    release: 0.03,
  });
  const breeze = gain(
    air(
      seconds,
      glideThrough(
        seconds,
        [
          [0, 1000],
          [0.17, 2600],
        ],
        "in",
      ),
      1.2,
      9,
    ),
    envelope(seconds, { attack: 0.04, decay: 0.2, release: 0.03 }),
  );
  const out = mix([whee, { x: breeze, gain: 0.6 }]);
  return room(out, { mix: 0.12, decay: 0.25, tail: 0.04 });
}

/**
 * A row's recipes, in the sprite's order, each at the design's peak, those
 * in a room fading out longer for its tail.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  { name: "row-1", peak: -10, fadeOut: 0.04, make: rowOne },
  { name: "row-2", peak: -6, fadeOut: 0.04, make: rowTwo },
  { name: "row-3", peak: -4.5, fadeOut: 0.04, make: rowThree },
  { name: "row-4", peak: -4, fadeOut: 0.05, make: rowFour },
  { name: "crackle", peak: -10, make: crackle },
  { name: "hop", peak: -14, make: hop },
  { name: "chain", peak: -10, fadeOut: 0.02, make: chain },
];
