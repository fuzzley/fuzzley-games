// The sounds of the game going on about the clump, the design's recipes on
// the house's synth: a new level and a level that brings new shapes, the
// static meter filling, the shake and each fuzzball tumbling, and the pile
// coming near the rim and getting clear again.

import { SR, filter, gain, mix, noise, seeded } from "@fz/dev/synth";
import {
  air,
  bell,
  crackles,
  envelope,
  glideThrough,
  hann,
  keyNote,
  mixAtLeast,
  room,
  tone,
  tremolo,
} from "./voices.mjs";

/** @import { Layer, Signal } from "@fz/dev/synth" */
/** @import { Recipe } from "../build-sounds.mjs" */

/**
 * Returns the level going up: two rising bell notes, G5 then C6.
 *
 * @returns {Signal}
 */
function level() {
  const out = mix([
    bell(keyNote("G5"), 0.3),
    { x: bell(keyNote("C6"), 0.32), at: 0.13 },
  ]);
  return room(out, { mix: 0.18, decay: 0.4, tail: 0.04 });
}

/**
 * Returns the friendly three-note figure of new shapes joining the crowd:
 * E5, G5, A5.
 *
 * @returns {Signal}
 */
function arrive() {
  const strike = { bright: 0.9, attack: 0.006, strike: 0.03 };
  const out = mix([
    bell(keyNote("E5"), 0.28, strike),
    { x: bell(keyNote("G5"), 0.28, strike), at: 0.1, gain: 0.9 },
    { x: bell(keyNote("A5"), 0.3, strike), at: 0.2, gain: 0.95 },
  ]);
  return room(out, { mix: 0.18, decay: 0.35, tail: 0.06 });
}

/**
 * Returns the soft rising shimmer, with a few crackles in it, of the static
 * meter filling: C6, E6, G6 and C7, each a little later and softer.
 *
 * @returns {Signal}
 */
function staticFull() {
  const seconds = 0.6;
  /** @type {Layer[]} */
  const layers = ["C6", "E6", "G6", "C7"].map((name, k) => ({
    x: tremolo(
      tone(seconds - k * 0.08, keyNote(name), 0.2, {
        attack: 0.16,
        decay: 0.55,
        release: 0.08,
      }),
      9 + 2.3 * k,
      0.5,
      k / 4,
    ),
    at: k * 0.08,
    gain: 1 - 0.18 * k,
  }));
  layers.push({
    x: crackles(0.36, 6, [1600, 2400], 23),
    at: 0.12,
    gain: 1.4,
  });
  return room(mixAtLeast(seconds, layers), {
    mix: 0.2,
    decay: 0.4,
    tail: 0.05,
  });
}

/**
 * Returns the board being shaken: a soft low rattle of 12 shakes at 14 a
 * second, alternating between two bands, each with a soft knock on C4,
 * fading out.
 *
 * @returns {Signal}
 */
function shake() {
  const seconds = 0.9;
  const random = seeded(29);
  /** @type {[Layer[], Layer[]]} */
  const sides = [[], []];
  /** @type {Layer[]} */
  const knocks = [];
  for (let k = 0; k < 12; k++) {
    const start = 0.01 + k / 14;
    const strength = Math.exp(-k * 0.17);
    for (let g = 0; g < 5; g++) {
      const length = 0.004 + random() * 0.004;
      sides[k % 2]?.push({
        x: gain(noise("white", length, 100 + 8 * k + g), hann(length)),
        at: start + random() * 0.03,
        gain: strength * (0.5 + 0.5 * random()),
      });
    }
    knocks.push({
      x: tone(0.05, keyNote("C4"), 0.5, {
        attack: 0.006,
        decay: 0.045,
        release: 0.01,
      }),
      at: start,
      gain: strength,
    });
  }
  const rattle = mixAtLeast(seconds, [
    filter(mixAtLeast(seconds, sides[0]), "bp", 560, 1.1),
    filter(mixAtLeast(seconds, sides[1]), "bp", 760, 1.1),
    { x: mixAtLeast(seconds, knocks), gain: 0.25 },
  ]);
  const out = filter(filter(rattle, "lp", 2400), "hp", 160);
  return gain(out, envelope(out.length / SR, { attack: 0.008, release: 0.1 }));
}

/**
 * Returns the soft knock of a fuzzball tumbling into a hole, lower than a
 * hop: G4 falling to D4, with a tap of air.
 *
 * @returns {Signal}
 */
function tumble() {
  const seconds = 0.045;
  const path = glideThrough(
    seconds,
    [
      [0, keyNote("G4")],
      [0.035, keyNote("D4")],
    ],
    "out",
  );
  const knock = tone(seconds, path, 0.6, {
    attack: 0.004,
    decay: 0.04,
    release: 0.008,
  });
  const tap = gain(
    air(seconds, 900, 0.8, 10),
    envelope(seconds, { attack: 0.003, decay: 0.015, release: 0.008 }),
  );
  return mix([knock, { x: tap, gain: 0.7 }]);
}

/**
 * Returns the nudge of the pile nearing the rim: two low soft pulses on C4.
 *
 * @returns {Signal}
 */
function worry() {
  const shape = { attack: 0.02, hold: 0.02, decay: 0.16, release: 0.03 };
  return mixAtLeast(0.35, [
    tone(0.16, keyNote("C4"), 1, shape),
    { x: tone(0.16, keyNote("C4"), 1, shape), at: 0.18, gain: 0.8 },
  ]);
}

/**
 * Returns the soft falling sigh of the pile getting clear of the rim: air
 * falling from 2.2 kHz to 600 Hz over a faint hum from G5 down to C5.
 *
 * @returns {Signal}
 */
function relief() {
  const seconds = 0.3;
  const sigh = gain(
    air(
      seconds,
      glideThrough(
        seconds,
        [
          [0, 2200],
          [0.28, 600],
        ],
        "out",
      ),
      1,
      11,
    ),
    envelope(seconds, { attack: 0.07, decay: 0.3, release: 0.05 }),
  );
  const hum = tone(
    seconds,
    glideThrough(
      seconds,
      [
        [0, keyNote("G5")],
        [0.25, keyNote("C5")],
      ],
      "out",
    ),
    0.1,
    { attack: 0.06, decay: 0.3, release: 0.05 },
  );
  return mix([sigh, { x: hum, gain: 0.08 }]);
}

/**
 * The recipes of the game going on, in the sprite's order, each at the
 * design's peak, those in a room fading out longer for its tail.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  { name: "level", peak: -8, fadeOut: 0.03, make: level },
  { name: "arrive", peak: -8, fadeOut: 0.03, make: arrive },
  { name: "static-full", peak: -6.5, fadeOut: 0.04, make: staticFull },
  { name: "shake", peak: -6, make: shake },
  { name: "tumble", peak: -14, make: tumble },
  { name: "worry", peak: -11, make: worry },
  { name: "relief", peak: -8, make: relief },
];
