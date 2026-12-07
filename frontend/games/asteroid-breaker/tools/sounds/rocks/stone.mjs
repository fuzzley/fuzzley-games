// Stone breaks, held stone hits, shared rock-size definitions and the
// clustered small-rock break.

import {
  between,
  crack,
  knock,
  mix,
  near,
  reverb,
  rubble,
  scatter,
  seeded,
  slivers,
  thump,
} from "@fz/dev/synth";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/** @typedef {"small" | "medium" | "large"} Size A rock's size, which is its break's level too. */

/** @typedef {readonly [number, number]} Band The lowest and the highest pitch of a band, in Hz. */

/** The sizes a rock breaks at, smallest first. */
export const SIZES = /** @type {const} */ (["small", "medium", "large"]);

/**
 * What a stone of each size breaks with: its knock's lowest mode, in Hz,
 * and the seconds it rings; its crack's snaps, the time they run over and
 * their band; its debris, how many grains over how long, in what band and
 * how long each; and its room.
 *
 * @typedef {object} StoneBreak
 * @property {number} knock
 * @property {number} ring
 * @property {number} snaps
 * @property {number} over
 * @property {Band} band
 * @property {number} grains
 * @property {number} fall
 * @property {Band} grit
 * @property {number} grain
 * @property {number} room
 * @property {number} wet
 */

/** @type {Readonly<Record<Size, StoneBreak>>} */
export const STONE = {
  small: {
    knock: 560,
    ring: 0.055,
    snaps: 2,
    over: 0.004,
    band: [3200, 9500],
    grains: 10,
    fall: 0.13,
    grit: [1800, 7000],
    grain: 0.011,
    room: 0.14,
    wet: 0.07,
  },
  medium: {
    knock: 345,
    ring: 0.085,
    snaps: 3,
    over: 0.01,
    band: [2500, 8500],
    grains: 18,
    fall: 0.25,
    grit: [1000, 5500],
    grain: 0.015,
    room: 0.2,
    wet: 0.09,
  },
  large: {
    knock: 232,
    ring: 0.14,
    snaps: 4,
    over: 0.018,
    band: [1900, 7500],
    grains: 30,
    fall: 0.42,
    grit: [520, 4200],
    grain: 0.021,
    room: 0.28,
    wet: 0.11,
  },
};

/**
 * Returns a stone breaking, dry: a crack, a knock sized to it, and a
 * crumble of debris that settles; a large one has a thump under its knock.
 *
 * @param {Size} size
 * @param {number} seed
 * @param {number} [tone] Its pitch against plain stone's: under 1 is darker.
 * @returns {Signal}
 */
export function stone(size, seed, tone = 1) {
  const s = STONE[size];
  const random = seeded(seed);
  const tune = tone * near(random, 0.05);
  const ring = near(random, 0.16);
  const layers = [
    {
      x: crack({
        seed: seed + 1,
        snaps: s.snaps,
        over: s.over,
        low: s.band[0] * tone,
        high: s.band[1] * tone,
      }),
      gain: 0.8,
    },
    {
      x: knock({
        freq: s.knock * tune,
        decay: s.ring * ring,
        seed: seed + 2,
        tilt: size === "large" ? 0.2 : 0.7,
        dull: 0.7,
      }),
    },
    {
      x: rubble({
        count: s.grains + Math.round(random() * 3 - 1),
        seconds: s.fall * near(random, 0.18),
        seed: seed + 3,
        low: s.grit[0] * tone,
        high: s.grit[1] * tone,
        grain: s.grain,
      }),
      at: 0.006,
      gain: 0.9,
    },
  ];
  if (size === "large") {
    layers.push({
      x: thump({ from: 118 * tune, to: 62 * tune, over: 0.09, decay: 0.16 }),
      gain: 0.22,
    });
  }
  return mix(layers);
}

/** @type {readonly Recipe[]} */
export const STONE_BREAK_SOUNDS = [
  ...SIZES.map((size) => ({
    name: `break-stone-${size}`,
    about: `A ${size} stone breaks: a crack, a knock of a few low, scattered partials sized to it, and a crumble of debris that settles.`,
    takes: 3,
    level: size,
    plays: [`broken (stone, ${size})`],
    make: (/** @type {number} */ _take, /** @type {number} */ seed) =>
      reverb(stone(size, seed), {
        decay: STONE[size].room,
        mix: STONE[size].wet,
        damp: 0.5,
      }),
  })),
];

/** @type {Recipe} */
export const HIT_STONE = {
  name: "hit-stone",
  about:
    "A boulder or a lodestone holds a hit: a knock and a crack, with no crumble, as nothing came off.",
  takes: 3,
  level: "small",
  plays: ["hit (stone, lodestone, held)"],
  make: (_take, seed) => {
    const random = seeded(seed);
    return reverb(
      mix([
        {
          x: crack({ seed: seed + 1, over: 0.004, low: 2800 }),
          gain: 0.8,
        },
        {
          x: knock({
            freq: 430 * near(random, 0.06),
            decay: 0.06 * near(random, 0.15),
            seed: seed + 2,
          }),
        },
      ]),
      { decay: 0.12, mix: 0.07, damp: 0.5 },
    );
  },
};

/** @type {Recipe} */
export const BREAK_CLUSTER = {
  name: "break-cluster",
  about:
    "Many small rocks break in one frame, heard as one sound: a patter of small stone knocks and a few glassy ticks over a shared crumble, with no crack of its own.",
  takes: 3,
  level: "medium",
  plays: ["broken (more than three in a frame, with the largest breaks)"],
  make: (_take, seed) => {
    const random = seeded(seed);
    const seconds = 0.3 * near(random, 0.15);
    const patter = scatter({
      count: 13 + Math.floor(random() * 4),
      seconds,
      seed: seed + 1,
      bias: 1.3,
      grain: (i, r) =>
        mix([
          {
            x: crack({
              seed: seed + 30 + i,
              snaps: 1,
              low: 3000,
              high: 8500,
              snap: 0.0025,
            }),
            gain: 0.35,
          },
          {
            x: knock({
              freq: between(r, 380, 900),
              decay: between(r, 0.03, 0.06),
              seed: seed + 60 + i,
            }),
          },
        ]),
      level: (share) => 0.75 - 0.35 * share,
    });
    return reverb(
      mix([
        patter,
        {
          x: slivers({
            count: 6,
            seconds: seconds * 1.1,
            seed: seed + 3,
            low: 3500,
            high: 8500,
            ring: 0.04,
            bias: 1,
          }),
          at: 0.01,
          gain: 0.3,
        },
        {
          x: rubble({
            count: 26,
            seconds: 0.42,
            seed: seed + 4,
            low: 1100,
            high: 6000,
            grain: 0.012,
            bias: 1.3,
            bed: 0.7,
          }),
          at: 0.004,
          gain: 0.8,
        },
      ]),
      { decay: 0.22, mix: 0.1, damp: 0.5 },
    );
  },
};
