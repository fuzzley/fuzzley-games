// Volatile rock fuses and large/small blasts.

import {
  MASS,
  crack,
  crackle,
  drive,
  fade,
  filter,
  gain,
  glide,
  knock,
  mix,
  near,
  noise,
  osc,
  perc,
  reverb,
  seeded,
  thump,
  unit,
} from "@fz/dev/synth";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/**
 * Returns a volatile rock going off: a click, a body of driven noise
 * closing down, a knock and a boom that falls in pitch under it, which
 * speak in their upper modes and harmonics, a tail of noise that falls
 * after it, and embers spitting. The small one is higher, shorter and
 * drier.
 *
 * @param {boolean} big
 * @param {number} seed
 * @returns {Signal}
 */
function blast(big, seed) {
  const random = seeded(seed);
  const tune = near(random, 0.06);
  const time = (big ? 1 : 0.62) * near(random, 0.12);
  const bodyTime = 0.4 * time;
  const body = gain(
    filter(
      filter(
        drive(
          mix([
            noise("white", bodyTime, seed + 2),
            { x: noise("pink", bodyTime, seed + 6), gain: 3 },
          ]),
          3,
        ),
        "lp",
        glide(
          (big ? 3400 : 4400) * tune,
          (big ? 520 : 700) * tune,
          bodyTime * 0.7,
          bodyTime,
          1.5,
        ),
        0.9,
      ),
      "hp",
      170,
      0.707,
    ),
    perc(0.002, bodyTime * 0.9, bodyTime),
  );
  const tailTime = 0.9 * time;
  // The tail falls 30 dB over its time and is faded out at its end, so it
  // is heard after the body, and stays above the lows, where four blasts'
  // tails at once would be mud.
  const tail = fade(
    gain(
      filter(
        noise("pink", tailTime, seed + 3),
        "bp",
        glide(1700 * tune, 420, tailTime, tailTime),
        0.9,
      ),
      perc(0.03, tailTime * 1.8, tailTime),
    ),
    0,
    tailTime * 0.4,
  );
  // The whole is driven a little, as a blast overloads whatever hears it,
  // which brings its body up under its click.
  return reverb(
    drive(
      gain(
        mix([
          {
            x: crack({ seed: seed + 1, snaps: 2, over: 0.003, snap: 0.004 }),
            gain: 0.6,
          },
          { x: unit(body) },
          {
            x: knock({
              freq: (big ? 175 : 240) * tune,
              decay: 0.2 * time,
              seed: seed + 5,
              ratios: MASS,
              tilt: 0.15,
              hard: 3,
            }),
            gain: 0.5,
          },
          {
            x: thump({
              from: (big ? 128 : 172) * tune,
              to: (big ? 46 : 72) * tune,
              over: 0.24 * time,
              decay: 0.42 * time,
              hard: 3.5,
            }),
            gain: 0.24,
          },
          { x: unit(tail), at: 0.02, gain: 0.3 },
          {
            x: crackle({
              count: big ? 26 : 14,
              seconds: tailTime * 0.85,
              seed: seed + 4,
              bias: 1.4,
            }),
            at: 0.06,
            gain: 0.35,
          },
        ]),
        0.5,
      ),
      2,
    ),
    { decay: big ? 0.45 : 0.3, mix: 0.12, damp: 0.5 },
  );
}

/** @type {readonly Recipe[]} */
export const VOLATILE_SOUNDS = [
  {
    name: "fuse-volatile",
    about:
      "A volatile rock's seams flare just before it goes off: a sizzle of noise and a whine, both rising fast, with specks spitting faster as it comes.",
    level: "small",
    plays: ["lit (a volatile rock's fuse)"],
    make: (_take, seed) => {
      const rise = 0.1;
      const seconds = 0.114;
      const sizzle = filter(
        noise("white", seconds, seed),
        "bp",
        glide(1800, 6500, rise, seconds),
        1.6,
      );
      const whine = filter(
        osc("saw", glide(700, 2600, rise, seconds), seconds),
        "lp",
        5000,
        1,
      );
      return gain(
        mix([
          sizzle,
          { x: whine, gain: 0.3 },
          {
            x: crackle({
              count: 16,
              seconds: rise,
              seed: seed + 1,
              bias: 0.6,
              low: 3000,
              fade: -0.5,
            }),
            gain: 0.25,
          },
        ]),
        (t) => Math.min(1, t / rise) ** 2.2,
      );
    },
  },
  {
    name: "blast-volatile",
    about:
      "A volatile rock goes off: a click, a body of driven noise closing down, a boom falling in pitch that speaks in its harmonics, a tail of noise falling after it, and embers spitting.",
    takes: 3,
    level: "huge",
    plays: ["blast (large or medium)"],
    make: (_take, seed) => blast(true, seed),
  },
  {
    name: "blast-volatile-small",
    about:
      "A small volatile rock goes off, or a later link of a chain of blasts: the blast, higher, shorter and drier.",
    takes: 2,
    level: "large",
    plays: ["blast (small)"],
    make: (_take, seed) => blast(false, seed),
  },
];
