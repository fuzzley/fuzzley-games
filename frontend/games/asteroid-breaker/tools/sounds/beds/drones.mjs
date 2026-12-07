// The two drone beds, Iron reach and Storm: 16-second low drones under cold
// air, far-off metal rings, swept wind and distant rumbles.

import {
  TAU,
  drive,
  filter,
  gain,
  modes,
  noise,
  normalize,
  pitch,
  points,
  seeded,
} from "@fz/dev/synth";
import {
  BED,
  drone,
  air,
  together,
  leveled,
  strewn,
  roomed,
} from "./parts.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */
/** @import { Stereo } from "./parts.mjs" */

/**
 * Returns a sound with whatever holds it off the middle taken out, which a
 * loop can't leave to a filter.
 *
 * @param {Signal} x
 * @returns {Signal}
 */
function zeroed(x) {
  let sum = 0;
  for (let i = 0; i < x.length; i++) sum += x[i] ?? 0;
  const mean = sum / x.length;
  return x.map((v) => v - mean);
}

/**
 * Returns a far-off ring of metal: a few partials that are no whole
 * multiples of each other, the higher dying sooner, its strike softened and
 * its highs dulled by distance.
 *
 * @param {number} freq
 * @param {readonly number[]} ratios Its partials' pitches over its lowest.
 * @param {number} ring Seconds its lowest partial rings.
 * @param {number} seed
 * @returns {Signal}
 */
function farMetal(freq, ratios, ring, seed) {
  const random = seeded(seed);
  const struck = modes(
    ratios.map((ratio, k) => ({
      freq: freq * ratio,
      decay: ring / (1 + 0.5 * k),
      gain: 1 / (1 + 0.7 * k),
      phase: random(),
    })),
    ring,
  );
  return filter(
    gain(
      struck,
      points(
        [
          [0, 0],
          [0.06, 1],
          [ring, 1],
        ],
        ring,
      ),
    ),
    "lp",
    2600,
    0.6,
  );
}

/**
 * Returns a far-off rumble: dark noise that rolls up and dies away, driven
 * so a small speaker hears its harmonics where it can't hear the rumble.
 *
 * @param {number} seconds
 * @param {number} seed
 * @returns {Signal}
 */
function rumble(seconds, seed) {
  const roll = gain(
    filter(noise("brown", seconds, seed), "lp", 95, 0.8),
    points(
      [
        [0, 0],
        [seconds * 0.2, 1],
        [seconds * 0.42, 0.5],
        [seconds * 0.58, 0.8],
        [seconds, 0],
      ],
      seconds,
    ),
  );
  return filter(drive(normalize(roll, -4), 3), "lp", 600, 0.6);
}

/** @type {Recipe} */
export const IRON_REACH = {
  name: "bed-iron-reach",
  about:
    "Under the Iron reach, cold and heavy: a dark, undriven drone of A and E, a thin band of cold air high above it, and three far-off rings of metal that fade into a long room.",
  level: "bed",
  loop: true,
  plays: ["the Iron reach, waves 11 to 20"],
  make: (_take, seed) => {
    const low = drone(
      pitch("A0"),
      [
        { n: 2, gain: 0.42, apart: [1, -1], depth: 0.2 },
        { n: 3, gain: 0.26, apart: [-1, 1], depth: 0.3, turn: [0.5, 0.6] },
        {
          n: 4,
          gain: 0.42,
          apart: [1, -2],
          swells: 2,
          depth: 0.3,
          turn: [0.2, 0.3],
        },
        { n: 6, gain: 0.36, apart: [-2, 1], depth: 0.5, turn: [0.7, 0.5] },
        {
          n: 8,
          gain: 0.28,
          apart: [2, -1],
          swells: 3,
          depth: 0.6,
          turn: [0.1, 0.35],
        },
        {
          n: 12,
          gain: 0.2,
          apart: [-1, 3],
          swells: 2,
          depth: 0.7,
          turn: [0.45, 0.2],
        },
        {
          n: 16,
          gain: 0.12,
          apart: [3, -2],
          swells: 3,
          depth: 0.8,
          turn: [0.8, 0.55],
        },
        {
          n: 24,
          gain: 0.06,
          apart: [-3, 2],
          swells: 2,
          depth: 0.8,
          turn: [0.3, 0.6],
        },
      ],
      BED,
      seed,
    );
    const cold = /** @type {Stereo} */ (
      [0, 1].map((ear) =>
        air("white", BED, seed + 2 + ear, {
          cutoff: (share) =>
            5200 * 2 ** (0.22 * Math.sin(TAU * (share + 0.3 * ear))),
          q: 4,
          level: (share) =>
            0.25 + 0.75 * (0.5 - 0.5 * Math.cos(TAU * (share + 0.35))),
        }),
      )
    );
    const bar = [1, 2.76, 5.4, 8.93];
    const plate = [1, 1.59, 2.14, 2.92, 3.65];
    const metal = strewn(
      [
        {
          x: farMetal(pitch("A3"), bar, 5, seed + 5),
          at: 1.6,
          where: -0.5,
          db: -11,
        },
        {
          x: farMetal(pitch("E4"), plate, 4.2, seed + 6),
          at: 7.9,
          where: 0.6,
          db: -13,
        },
        {
          x: farMetal(pitch("E3"), bar, 5.5, seed + 7),
          at: 11.7,
          where: -0.1,
          db: -14,
        },
      ],
      BED,
    );
    return together([
      leveled(low, -14),
      roomed(together([metal, leveled(cold, -34)]), BED, {
        decay: 2.6,
        mix: 0.6,
        damp: 0.6,
        size: 1.8,
      }),
    ]);
  },
};

/** @type {Recipe} */
export const STORM = {
  name: "bed-storm",
  about:
    "Under the Storm, charged: a low drone on A whose tones beat fast against their twins and tremble, wind that is noise through a band swept up and down, other in each ear, and two far-off rumbles.",
  level: "bed",
  loop: true,
  plays: ["the Storm, waves 21 to 30"],
  make: (_take, seed) => {
    const low = drone(
      pitch("A0"),
      [
        { n: 2, gain: 0.45, apart: [3, -2], swells: 2, depth: 0.3 },
        {
          n: 4,
          gain: 0.45,
          apart: [-4, 3],
          swells: 3,
          depth: 0.4,
          turn: [0.3, 0.5],
        },
        {
          n: 6,
          gain: 0.2,
          apart: [5, -3],
          swells: 2,
          depth: 0.5,
          turn: [0.6, 0.3],
        },
        {
          n: 8,
          gain: 0.3,
          apart: [-3, 6],
          swells: 5,
          depth: 0.5,
          turn: [0.1, 0.4],
        },
        {
          n: 12,
          gain: 0.16,
          apart: [7, -5],
          swells: 3,
          depth: 0.6,
          turn: [0.75, 0.5],
        },
        {
          n: 16,
          gain: 0.12,
          apart: [-6, 4],
          swells: 4,
          depth: 0.6,
          turn: [0.4, 0.15],
        },
      ],
      BED,
      seed,
      0.6,
    );
    // The tremble of something charged: 6.5 Hz, which is 104 turns in the
    // loop, coming and going twice.
    const charged = /** @type {Stereo} */ (
      low.map((ear) =>
        ear.map((v, i) => {
          const share = i / ear.length;
          const depth = 0.16 * (0.5 - 0.5 * Math.cos(TAU * (2 * share + 0.2)));
          return v * (1 + depth * Math.sin(TAU * 104 * share));
        }),
      )
    );
    const wind = /** @type {Stereo} */ (
      [0, 1].map((ear) => {
        const sweep = (/** @type {number} */ share) =>
          0.6 * Math.sin(TAU * (2 * share + 0.1 + 0.07 * ear)) +
          0.3 * Math.sin(TAU * (3 * share + 0.55 - 0.05 * ear)) +
          0.15 * Math.sin(TAU * (5 * share + 0.3 + 0.1 * ear));
        return air("pink", BED, seed + 2 + ear, {
          cutoff: (share) => 650 * 2 ** (1.1 * sweep(share)),
          q: 2.2,
          level: (share) => Math.max(0.05, 0.5 + 0.48 * sweep(share)) ** 1.3,
        });
      })
    );
    const far = strewn(
      [
        { x: rumble(3.6, seed + 5), at: 4.4, where: -0.4, db: -15 },
        { x: rumble(2.8, seed + 6), at: 11.6, where: 0.5, db: -18 },
      ],
      BED,
    );
    const [left, right] = together([
      leveled(charged, -14),
      roomed(together([leveled(wind, -21), far]), BED, {
        decay: 1.6,
        mix: 0.25,
      }),
    ]);
    return [zeroed(left), zeroed(right)];
  },
};
