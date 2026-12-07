// Boulder held hits and three-beat set-piece boulder breaks.

import {
  MASS,
  between,
  crack,
  drive,
  filter,
  gain,
  glide,
  knock,
  mix,
  near,
  noise,
  perc,
  reverb,
  rubble,
  scatter,
  seeded,
  thump,
  unit,
} from "@fz/dev/synth";

/** @import { Recipe } from "../../build-sounds.mjs" */

/** @type {readonly Recipe[]} */
export const BOULDER_SOUNDS = [
  {
    name: "hit-boulder",
    about:
      "A boulder holds a hit: a deep knock and a thump, and a crack that runs on through it, its snaps slowing and falling.",
    takes: 3,
    level: "medium",
    plays: ["hit (boulder, held)"],
    make: (_take, seed) => {
      const random = seeded(seed);
      const tune = near(random, 0.05);
      const fissure = scatter({
        count: 9,
        seconds: 0.16 * near(random, 0.15),
        seed: seed + 4,
        bias: 1.4,
        grain: (i, r, share) =>
          gain(
            crack({
              seed: seed + 50 + i,
              snaps: 1,
              low: 2600 * (1 - 0.5 * share),
              high: 8000 * (1 - 0.5 * share),
              snap: 0.003 + 0.004 * share,
            }),
            between(r, 0.4, 1),
          ),
        level: (share) => 1 - 0.6 * share,
      });
      return reverb(
        mix([
          {
            x: crack({
              seed: seed + 1,
              snaps: 3,
              over: 0.012,
              low: 2000,
              high: 7500,
            }),
            gain: 0.8,
          },
          {
            x: knock({
              freq: 188 * tune,
              decay: 0.17 * near(random, 0.15),
              seed: seed + 2,
              ratios: MASS,
              tilt: 0.15,
              hard: 2.5,
            }),
          },
          {
            x: thump({
              from: 105 * tune,
              to: 55 * tune,
              over: 0.1,
              decay: 0.2,
            }),
            gain: 0.2,
          },
          { x: fissure, at: 0.02, gain: 0.45 },
        ]),
        { decay: 0.32, mix: 0.12, damp: 0.5 },
      );
    },
  },
  {
    name: "break-boulder",
    about:
      "The boulder breaks, in three beats: a crack that flares, snaps quickening over a tearing rise; a deep split, a knock and a falling boom under a roar of noise; and large pieces thrown out, knocking over a rumble as they go.",
    level: "huge",
    plays: ["broken (boulder)"],
    make: (_take, seed) => {
      const flare = scatter({
        count: 14,
        seconds: 0.11,
        seed: seed + 1,
        bias: 0.6,
        grain: (i, r, share) =>
          gain(
            crack({
              seed: seed + 60 + i,
              snaps: 1,
              low: 2200 + 1500 * share,
              high: 9000,
              snap: 0.003,
            }),
            between(r, 0.5, 1),
          ),
        level: (share) => 0.3 + 0.7 * share,
      });
      const tear = gain(
        filter(
          noise("white", 0.12, seed + 9),
          "bp",
          glide(1200, 4500, 0.12, 0.12),
          1,
        ),
        (t) => Math.min(1, t / 0.115) ** 2,
      );
      const roar = gain(
        filter(
          filter(
            drive(
              mix([
                noise("white", 0.5, seed + 2),
                { x: noise("pink", 0.5, seed + 3), gain: 3 },
              ]),
              3,
            ),
            "lp",
            glide(2800, 480, 0.35, 0.5, 1.5),
            0.9,
          ),
          "hp",
          160,
          0.707,
        ),
        perc(0.002, 0.48, 0.5),
      );
      const split = mix([
        {
          x: crack({
            seed: seed + 4,
            snaps: 5,
            over: 0.03,
            low: 1500,
            high: 7000,
            snap: 0.006,
          }),
          gain: 0.8,
        },
        {
          x: knock({
            freq: 128,
            decay: 0.42,
            seed: seed + 5,
            ratios: MASS,
            tilt: 0.1,
            hard: 3,
          }),
        },
        {
          x: thump({ from: 92, to: 40, over: 0.3, decay: 0.55, hard: 3.5 }),
          gain: 0.3,
        },
        { x: unit(roar), gain: 0.9 },
      ]);
      const pieces = scatter({
        count: 9,
        seconds: 0.85,
        seed: seed + 6,
        bias: 1.5,
        grain: (i, r) =>
          mix([
            {
              x: crack({
                seed: seed + 80 + i,
                snaps: 1,
                low: 1800,
                high: 6500,
              }),
              gain: 0.5,
            },
            {
              x: knock({
                freq: between(r, 150, 400),
                decay: between(r, 0.09, 0.18),
                seed: seed + 90 + i,
                tilt: 0.3,
              }),
            },
          ]),
        level: (share) => 0.7 - 0.45 * share,
      });
      const rumble = gain(
        filter(
          drive(gain(noise("brown", 1.4, seed + 7), 4), 3),
          "bp",
          glide(700, 280, 1.2, 1.4),
          0.8,
        ),
        perc(0.08, 1.3, 1.4),
      );
      return reverb(
        mix([
          { x: flare, gain: 1.1 },
          { x: unit(tear), gain: 0.3 },
          { x: split, at: 0.12 },
          { x: pieces, at: 0.3 },
          { x: unit(rumble), at: 0.16, gain: 0.5 },
          {
            x: rubble({
              count: 40,
              seconds: 1.1,
              seed: seed + 8,
              low: 400,
              high: 3500,
              grain: 0.016,
              bias: 1.4,
            }),
            at: 0.2,
            gain: 0.6,
          },
        ]),
        { decay: 0.6, mix: 0.16, damp: 0.5, size: 1.3 },
      );
    },
  },
];
