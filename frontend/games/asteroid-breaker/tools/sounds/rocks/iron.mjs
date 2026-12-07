// Iron breaks and held iron hits: heavy clanks, ringing anvils and clattering plates.

import {
  between,
  clank,
  drive,
  gain,
  knock,
  mix,
  near,
  pitch,
  reverb,
  scatter,
  seeded,
} from "@fz/dev/synth";
import { SIZES } from "./stone.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */
/** @import { Band, Size } from "./stone.mjs" */

/**
 * What iron of each size breaks with: its clank's lowest partial, in Hz,
 * and the seconds it rings; its plates, how many clatter over how long, in
 * what band and how long each rings; and the knock of its weight.
 *
 * @typedef {object} IronBreak
 * @property {number} freq
 * @property {number} ring
 * @property {number} plates
 * @property {number} clatter
 * @property {Band} plate
 * @property {number} plateRing
 * @property {number} thud
 * @property {number} thudRing
 * @property {number} room
 */

/** @type {Readonly<Record<Size, IronBreak>>} */
const IRON_SIZES = {
  small: {
    freq: 1180,
    ring: 0.28,
    plates: 3,
    clatter: 0.15,
    plate: [1900, 3100],
    plateRing: 0.07,
    thud: 330,
    thudRing: 0.05,
    room: 0.2,
  },
  medium: {
    freq: 790,
    ring: 0.5,
    plates: 4,
    clatter: 0.26,
    plate: [1300, 2400],
    plateRing: 0.11,
    thud: 215,
    thudRing: 0.08,
    room: 0.3,
  },
  large: {
    freq: 500,
    ring: 0.7,
    plates: 6,
    clatter: 0.4,
    plate: [850, 1800],
    plateRing: 0.16,
    thud: 140,
    thudRing: 0.12,
    room: 0.4,
  },
};

/**
 * Returns iron breaking: a heavy clank whose partials ring on, the knock
 * of its weight under it, and its plates clattering after, each a smaller
 * clank.
 *
 * @param {Size} size
 * @param {number} seed
 * @returns {Signal}
 */
function iron(size, seed) {
  const s = IRON_SIZES[size];
  const random = seeded(seed);
  const tune = near(random, 0.05);
  const ring = near(random, 0.15);
  // Driven a little, as a hard hit makes iron clang: the ring comes up
  // under the strike, and its partials rub against each other.
  const dry = drive(
    gain(
      mix([
        {
          x: clank({
            freq: s.freq * tune,
            ring: s.ring * ring,
            seed,
            strike: 0.45,
          }),
        },
        {
          x: knock({
            freq: s.thud * tune,
            decay: s.thudRing,
            seed: seed + 2,
            tilt: 0.3,
            hard: 2.5,
          }),
          gain: 0.45,
        },
        {
          x: scatter({
            count: s.plates,
            seconds: s.clatter * near(random, 0.18),
            seed: seed + 4,
            bias: 1.2,
            grain: (i, r) =>
              clank({
                freq: between(r, s.plate[0], s.plate[1]),
                ring: s.plateRing * between(r, 0.7, 1.3),
                seed: seed + 40 + i,
                ratios: [1, 1.52, 2.31, 3.17, 4.4],
                strike: 0.9,
              }),
            level: (share) => 0.55 - 0.3 * share,
          }),
          at: 0.035 + 0.02 * random(),
        },
      ]),
      0.6,
    ),
    1.8,
  );
  return reverb(dry, { decay: s.room, mix: 0.1, damp: 0.3 });
}

/**
 * How loud each partial of the anvil rings for each take of a held hit:
 * the same lump struck in four places, so no two hits ring alike.
 */
const ANVIL_STRIKES = [
  [1, 0.25, 0.8, 0.2, 0.6, 0.15, 0.4, 0.1],
  [0.3, 1, 0.25, 0.85, 0.2, 0.6, 0.15, 0.3],
  [0.8, 0.7, 0.15, 0.3, 0.9, 0.2, 0.5, 0.15],
  [0.2, 0.5, 1, 0.6, 0.15, 0.45, 0.2, 0.25],
];

/** @type {readonly Recipe[]} */
export const IRON_BREAK_SOUNDS = [
  ...SIZES.map((size) => ({
    name: `break-iron-${size}`,
    about: `A ${size} rock of iron breaks: a heavy clank of partials that disagree and ring on, the knock of its weight, and its plates clattering after.`,
    takes: 2,
    level: size,
    plays: [`broken (iron, ${size})`],
    make: (/** @type {number} */ _take, /** @type {number} */ seed) =>
      iron(size, seed),
  })),
];

/** @type {Recipe} */
export const HIT_IRON = {
  name: "hit-iron",
  about:
    "A shot rings off iron that holds: a bright clank and a ring, each take the same anvil struck elsewhere, so other partials of it ring loudest.",
  takes: 4,
  level: "small",
  plays: ["hit (iron, held)", "shielded"],
  make: (take, seed) => {
    const random = seeded(seed);
    return reverb(
      clank({
        freq: pitch("C6"),
        ring: 0.44 * near(random, 0.12),
        seed,
        lump: 20261114,
        weights: ANVIL_STRIKES[take % ANVIL_STRIKES.length] ?? [],
        strike: 0.8,
      }),
      { decay: 0.3, mix: 0.1, damp: 0.25 },
    );
  },
};
