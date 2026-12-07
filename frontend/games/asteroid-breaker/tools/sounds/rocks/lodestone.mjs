// Lodestone breaks: darker stone breaks over a falling buzz as its field lets go.

import {
  SR,
  drive,
  fade,
  filter,
  gain,
  glide,
  mix,
  near,
  osc,
  pitch,
  reverb,
  seeded,
  unit,
} from "@fz/dev/synth";
import { SIZES, STONE, stone } from "./stone.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */
/** @import { Size } from "./stone.mjs" */

/** The notes a lodestone's tone bends from and to at each size, an A and an E, and over how long. */
const WUB = {
  small: { from: "E4", to: "A3", seconds: 0.15 },
  medium: { from: "A3", to: "E3", seconds: 0.28 },
  large: { from: "E3", to: "A2", seconds: 0.42 },
};

/**
 * Returns a lodestone's "wub": a dark, buzzing tone that bends down a
 * fourth or a fifth as its field lets go, a filter closing over it, its
 * wobble slowing as it falls.
 *
 * @param {Size} size
 * @param {number} seed
 * @returns {Signal}
 */
function wub(size, seed) {
  const w = WUB[size];
  const random = seeded(seed);
  const seconds = w.seconds * near(random, 0.15);
  const from = pitch(w.from);
  const to = pitch(w.to);
  const freq = glide(from, to, seconds * 0.8, seconds, 1.4);
  const buzz = drive(
    mix([
      osc("saw", freq, seconds),
      {
        x: osc("pulse", gain(freq, 1.006), seconds, { width: 0.3 }),
        gain: 0.5,
      },
    ]),
    2,
  );
  const wobble = osc(
    "sine",
    glide(26 * near(random, 0.15), 9, seconds, seconds),
    seconds,
    { phase: 0.25 },
  );
  // It falls 30 dB over its time, so it is still heard as the knock over
  // it dies, and is faded out at its end.
  const shape = wobble.map(
    (v, i) =>
      (0.5 + 0.5 * v) *
      Math.min(1, i / SR / 0.006) *
      Math.exp((-3.5 * i) / SR / seconds),
  );
  // Its lowest partial is cut: the ear hears the note from the partials over
  // it, and a phone has nothing under them to give.
  return fade(
    gain(
      filter(
        filter(buzz, "lp", glide(from * 8, to * 4, seconds, seconds, 1.3), 3),
        "hp",
        240,
        0.707,
      ),
      shape,
    ),
    0,
    seconds * 0.3,
  );
}

/** @type {readonly Recipe[]} */
export const LODESTONE_SOUNDS = [
  ...SIZES.map((size) => ({
    name: `break-lodestone-${size}`,
    about: `A ${size} lodestone breaks: a darker stone's crack, knock and crumble over a buzzing tone that bends down from ${WUB[size].from} to ${WUB[size].to} as its field lets go.`,
    takes: 2,
    level: size,
    plays: [`broken (lodestone, ${size})`],
    make: (/** @type {number} */ _take, /** @type {number} */ seed) =>
      reverb(
        mix([
          stone(size, seed, 0.78),
          { x: unit(wub(size, seed + 9)), at: 0.004, gain: 0.85 },
        ]),
        { decay: STONE[size].room + 0.05, mix: STONE[size].wet, damp: 0.6 },
      ),
  })),
];
