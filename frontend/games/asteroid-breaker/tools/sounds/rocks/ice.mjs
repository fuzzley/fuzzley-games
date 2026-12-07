// Ice breaks: sharp cracks, glassy pane partials and sprays of slivers.

import {
  between,
  crack,
  drive,
  filter,
  gain,
  knock,
  mix,
  modes,
  near,
  noise,
  perc,
  resonate,
  reverb,
  seeded,
  slivers,
  unit,
} from "@fz/dev/synth";
import { SIZES } from "./stone.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */
/** @import { Band, Size } from "./stone.mjs" */

/**
 * What ice of each size breaks with: the band its pane's partials lie in,
 * how many there are and the seconds the longest rings; how long the
 * shatter's burst of noise is; its slivers, how many over how long, in
 * what band and how long each pings; and where its lows are cut.
 *
 * @typedef {object} IceBreak
 * @property {number} base
 * @property {number} top
 * @property {number} partials
 * @property {number} ring
 * @property {number} burst
 * @property {number} chips
 * @property {number} spray
 * @property {Band} chip
 * @property {number} ping
 * @property {number} floor
 */

/** @type {Readonly<Record<Size, IceBreak>>} */
const ICE = {
  small: {
    base: 2300,
    top: 9800,
    partials: 9,
    ring: 0.09,
    burst: 0.05,
    chips: 14,
    spray: 0.12,
    chip: [4200, 10500],
    ping: 0.04,
    floor: 900,
  },
  medium: {
    base: 1500,
    top: 9200,
    partials: 13,
    ring: 0.14,
    burst: 0.08,
    chips: 24,
    spray: 0.25,
    chip: [3300, 9800],
    ping: 0.055,
    floor: 650,
  },
  large: {
    base: 950,
    top: 8600,
    partials: 18,
    ring: 0.2,
    burst: 0.12,
    chips: 36,
    spray: 0.36,
    chip: [2600, 9200],
    ping: 0.07,
    floor: 420,
  },
};

/**
 * Returns ice breaking: a sharp crack, a pane's many high partials struck
 * and shattered, dying fast, and a spray of slivers, with little under
 * them.
 *
 * @param {Size} size
 * @param {number} seed
 * @returns {Signal}
 */
function ice(size, seed) {
  const s = ICE[size];
  const random = seeded(seed);
  const tune = near(random, 0.06);
  const ring = near(random, 0.16);
  const pane = Array.from({ length: s.partials }, (_, k) => {
    const share = (k + 0.8 * random()) / s.partials;
    return {
      freq: s.base * tune * (s.top / s.base) ** share,
      decay: s.ring * ring * between(random, 0.45, 1.2) * (1 - 0.5 * share),
      gain: between(random, 0.4, 1) * (1 - 0.4 * share),
      phase: random(),
    };
  });
  const struck = modes(pane, s.ring * 1.5);
  const shattered = resonate(
    gain(noise("white", s.burst, seed + 4), perc(0.001, s.burst, s.burst)),
    pane.map((partial) => ({ ...partial, decay: partial.decay * 0.7 })),
    s.ring,
  );
  const layers = [
    {
      x: crack({
        seed: seed + 1,
        snaps: 2,
        over: 0.003,
        low: 5000,
        high: 12000,
        snap: 0.0025,
      }),
      gain: 0.4,
    },
    { x: unit(struck), gain: 0.5 },
    { x: unit(shattered) },
    {
      x: slivers({
        count: s.chips + Math.round(random() * 4 - 2),
        seconds: s.spray * near(random, 0.18),
        seed: seed + 3,
        low: s.chip[0],
        high: s.chip[1],
        ring: s.ping,
      }),
      at: 0.008,
      gain: 0.24,
    },
  ];
  if (size === "large") {
    layers.push({
      x: knock({ freq: 430 * tune, decay: 0.05, seed: seed + 2, hard: 1.5 }),
      gain: 0.25,
    });
  }
  // Driven a little, so the slivers that land together crunch rather than
  // spike, then cut under its floor, where ice has nothing.
  const dry = filter(
    drive(gain(unit(mix(layers)), 0.8), 1.5),
    "hp",
    s.floor,
    0.707,
  );
  return reverb(dry, {
    decay: 0.12 + 0.1 * SIZES.indexOf(size),
    mix: 0.09,
    damp: 0.2,
  });
}

/** @type {readonly Recipe[]} */
export const ICE_SOUNDS = [
  ...SIZES.map((size) => ({
    name: `break-ice-${size}`,
    about: `A ${size} rock of ice breaks: a sharp crack, a pane's many high partials struck and shattered, dying fast, and a spray of tinkling slivers.`,
    takes: 3,
    level: size,
    plays: [`broken (ice, ${size})`],
    make: (/** @type {number} */ _take, /** @type {number} */ seed) =>
      ice(size, seed),
  })),
];
