// Static charge and zap discharge sounds: full charge, drain, zap dash
// and landing arcs.

import {
  SR,
  degree,
  drive,
  filter,
  fm,
  fold,
  gain,
  glide,
  mix,
  noise,
  osc,
  perc,
  pitch,
  points,
  read,
  seeded,
  unit,
} from "@fz/dev/synth";
import {
  click,
  glass,
  mallet,
  roomed,
  sparkle,
  staticCrackle,
  sungTone,
  varied,
} from "../ship_parts.mjs";
import { crack, thump } from "./damage.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Param, Signal } from "@fz/dev/synth" */

/**
 * Returns an arc's noise: a burst of hiss at each discharge, the discharges
 * coming at a rate that may move, evenly for a buzz or at scattered gaps
 * for a crackle. It is full-band, so filter it to where it should sit.
 *
 * @param {number} seconds
 * @param {number} seed
 * @param {{ rate: Param, jitter?: number, burst?: number }} how
 *   How many discharges a second, how uneven their gaps are, from 0 (a
 *   buzz) to 1.6 (a crackle), and how long each burst takes to die, in
 *   seconds.
 * @returns {Signal}
 */
function arcing(seconds, seed, { rate, jitter = 1.4, burst = 0.003 }) {
  const random = seeded(seed);
  const hiss = noise("white", seconds, seed + 1);
  const keep = Math.exp(-Math.log(1000) / (burst * SR));
  let next = 0;
  let level = 0;
  for (let i = 0; i < hiss.length; i++) {
    if (i >= next) {
      level = 0.35 + 0.65 * random();
      next = i + (SR / read(rate, i)) * (1 - jitter / 2 + jitter * random());
    }
    hiss[i] = (hiss[i] ?? 0) * level;
    level *= keep;
  }
  return hiss;
}

/** @type {readonly Recipe[]} */
export const STATIC_SOUNDS = [
  {
    name: "static-full",
    about:
      "Static reaches full: a crackle that quickens over a rough buzz that climbs two octaves, both swelling, then a bright glass C6 with the C above it, a mallet's C5 under it and a little sparkle, saying ready.",
    level: "medium",
    plays: ["static reaches full"],
    make: (_take, seed) => {
      const climb = 0.3;
      const length = climb + 0.06;
      const swell = points(
        [
          [0, 0.15],
          [climb * 0.9, 1],
          [climb, 0.5],
          [climb + 0.05, 0],
        ],
        length,
        0.7,
      );
      const snaps = filter(
        arcing(length, seed, {
          rate: glide(45, 420, climb, length),
          jitter: 1.4,
          burst: 0.003,
        }),
        "bp",
        glide(1400, 4400, climb, length),
        0.9,
      );
      const pitched = glide(pitch("C3"), pitch("C5"), climb, length);
      const buzz = filter(
        mix([
          arcing(length, seed + 5, {
            rate: pitched,
            jitter: 0.15,
            burst: 0.004,
          }),
          { x: osc("pulse", pitched, length, { width: 0.18 }), gain: 0.2 },
        ]),
        "bp",
        glide(700, 2800, climb, length),
        1.6,
      );
      const ready = mix([
        glass(degree(5), 0.24, seed + 1),
        { x: glass(degree(10), 0.18, seed + 2), gain: 0.4 },
        { x: mallet(degree(0), 0.18, seed + 3), gain: 0.5 },
      ]);
      return roomed(
        mix([
          { x: gain(unit(snaps), swell), gain: 1 },
          { x: gain(unit(buzz), swell), gain: 0.5 },
          { x: unit(ready), at: climb, gain: 0.8 },
          {
            x: sparkle({ seconds: 0.1, seed: seed + 4, count: 5, ring: 0.06 }),
            at: climb + 0.03,
            gain: 0.2,
          },
        ]),
        0.52,
        { decay: 0.3, mix: 0.14 },
      );
    },
  },
  {
    name: "static-down",
    about:
      "Static drops a step: a soft sung blip falling from A5 to E5, with a few faint clicks of the charge letting go.",
    level: "small",
    plays: ["static falls a step"],
    make: (_take, seed) => {
      const seconds = 0.16;
      const blip = gain(
        sungTone(glide(pitch("A5"), pitch("E5"), 0.08, seconds), seconds, {
          index: 0.5,
        }),
        perc(0.005, 0.13, seconds),
      );
      return roomed(
        mix([
          blip,
          {
            x: staticCrackle({
              seconds: 0.09,
              seed,
              count: 5,
              low: 1500,
              high: 4000,
              length: 0.003,
              bias: 1.5,
            }),
            gain: 0.2,
          },
        ]),
        seconds,
        { decay: 0.12, mix: 0.08 },
      );
    },
  },
  {
    name: "zap-dash",
    about:
      "The charged dash: a crack and a chirp down, an arc that tears (bursts of hiss that slow, over a folded buzz), a whoosh up, a short driven thump with a rumble as thunder, and a glass C and G under falling crackle and sparkle.",
    level: "huge",
    plays: ["zapped (a dash at full static)"],
    make: (_take, seed) => {
      const seconds = 0.64;
      const tear = gain(
        filter(
          arcing(0.44, seed + 1, {
            rate: glide(360, 80, 0.4, 0.44),
            jitter: 1.4,
            burst: 0.0025,
          }),
          "bp",
          glide(5200, 1800, 0.4, 0.44),
          0.8,
        ),
        points(
          [
            [0, 1],
            [0.16, 0.85],
            [0.42, 0],
          ],
          0.44,
        ),
      );
      const buzz = gain(
        filter(
          fold(
            gain(
              filter(
                arcing(0.4, seed + 2, {
                  rate: glide(170, 75, 0.36, 0.4),
                  jitter: 0.3,
                  burst: 0.005,
                }),
                "bp",
                glide(2400, 900, 0.36, 0.4),
                0.7,
              ),
              3,
            ),
            1.6,
          ),
          "lp",
          9000,
        ),
        points(
          [
            [0, 1],
            [0.14, 0.8],
            [0.38, 0],
          ],
          0.4,
        ),
      );
      const rush = gain(
        filter(
          noise("pink", 0.3, seed + 3),
          "bp",
          glide(700, 4200, 0.22, 0.3),
          1.3,
        ),
        points(
          [
            [0, 0],
            [0.1, 1],
            [0.28, 0],
          ],
          0.3,
        ),
      );
      const thunder = mix([
        unit(thump(150, 50, 0.25, 0.32, 3.5)),
        {
          x: unit(
            drive(
              gain(
                filter(
                  noise("pink", 0.45, seed + 4),
                  "bp",
                  glide(750, 240, 0.35, 0.45),
                  0.8,
                ),
                gain(perc(0.006, 0.42, 0.45), 8),
              ),
              2,
            ),
          ),
          gain: 0.9,
        },
      ]);
      const chime = mix([
        glass(degree(5), 0.3, seed + 6),
        { x: glass(degree(8), 0.24, seed + 7), gain: 0.6 },
      ]);
      // The hits are driven together, which evens their peaks; what is tuned
      // or fine is laid over them clean.
      const hits = drive(
        unit(
          mix([
            { x: unit(crack(seed, 7000, 900)), gain: 0.7 },
            { x: unit(tear), gain: 0.9 },
            { x: unit(buzz), gain: 0.5 },
            { x: unit(rush), gain: 0.4 },
            { x: unit(thunder), at: 0.012, gain: 0.7 },
          ]),
        ),
        1.7,
      );
      const all = mix([
        hits,
        { x: unit(chime), at: 0.02, gain: 0.16 },
        {
          x: staticCrackle({
            seconds: 0.26,
            seed: seed + 8,
            count: 12,
            low: 2000,
            high: 7000,
            bias: 1.6,
          }),
          at: 0.32,
          gain: 0.35,
        },
        {
          x: sparkle({ seconds: 0.28, seed: seed + 9, count: 7, ring: 0.07 }),
          at: 0.26,
          gain: 0.1,
        },
      ]);
      return roomed(all, seconds, { decay: 0.45, mix: 0.16 });
    },
  },
  {
    name: "zap-arc",
    about:
      "An arc of the zap landing on a rock: a small click and a chirp down, 60 ms of crackle over a short buzz in a band of the take's own, and two or three stray snaps after.",
    takes: 4,
    level: "small",
    plays: ["a zap's arc reaches a rock"],
    make: (take, seed) => {
      const random = seeded(seed);
      const vary = varied(random);
      const seconds = 0.13;
      const band = [2300, 2900, 1900, 3200][take % 4] ?? 2600;
      const lasts = 0.06 * vary(0.2);
      const length = lasts + 0.02;
      const snap = gain(
        filter(
          arcing(length, seed + 1, {
            rate: glide(520 * vary(0.2), 150, lasts, length),
            jitter: 1.5,
            burst: 0.003,
          }),
          "bp",
          glide(band * 1.25, band * 0.75, lasts, length),
          1.2,
        ),
        perc(0.0005, lasts * 1.4, length),
      );
      const zzt = gain(
        filter(
          arcing(length, seed + 3, {
            rate: 230 * vary(0.15),
            jitter: 0.25,
            burst: 0.004,
          }),
          "bp",
          band * 0.55,
          2,
        ),
        perc(0.001, lasts, length),
      );
      const chirp = gain(
        fm(glide(band * 1.6, band * 0.4, 0.02, 0.035, 2), 1.41, 1.5, 0.035, {
          feedback: 0.8,
        }),
        perc(0.0004, 0.03, 0.035),
      );
      return roomed(
        filter(
          drive(
            unit(
              mix([
                {
                  x: unit(click(seed, { seconds: 0.003, freq: 2200 })),
                  gain: 0.2,
                },
                { x: unit(snap), gain: 1 },
                { x: unit(zzt), gain: 0.8 },
                { x: chirp, gain: 0.3 },
                {
                  x: staticCrackle({
                    seconds: 0.06,
                    seed: seed + 2,
                    count: 2 + Math.floor(random() * 3),
                    low: band * 0.6,
                    high: band * 1.6,
                    length: 0.004,
                  }),
                  at: lasts * 0.9,
                  gain: 0.6,
                },
              ]),
            ),
            3,
          ),
          "lp",
          7500,
        ),
        seconds,
        { decay: 0.14, mix: 0.1 },
      );
    },
  },
];
