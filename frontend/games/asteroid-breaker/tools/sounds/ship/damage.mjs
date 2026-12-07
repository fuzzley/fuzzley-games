// The pod's shield, hits, burst and guard end, alongside the shared thump
// and crack primitives used by the zap dash.

import {
  TAU,
  degree,
  drive,
  filter,
  gain,
  glide,
  mix,
  modes,
  noise,
  osc,
  perc,
  pitch,
  points,
  seeded,
  unit,
} from "@fz/dev/synth";
import {
  click,
  glass,
  puff,
  roomed,
  sparkle,
  staticCrackle,
  sungTone,
  varied,
} from "../ship_parts.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/**
 * Returns a thump a phone can hear: a sine that drops in pitch, driven hard
 * so its harmonics carry its size, with a drum skin's next two modes over
 * it, which a small speaker keeps when it loses the first.
 *
 * @param {number} from Where its pitch starts, in Hz.
 * @param {number} to Where it lands.
 * @param {number} fall How long the pitch takes to land, in seconds.
 * @param {number} decay How long it takes to die.
 * @param {number} [push] How hard it is driven.
 * @returns {Signal}
 */
export function thump(from, to, fall, decay, push = 3) {
  const seconds = decay * 1.1;
  const low = drive(
    gain(
      osc("sine", glide(from, to, fall, seconds, 1.5), seconds),
      perc(0.003, decay, seconds),
    ),
    push,
  );
  const skin = [
    { times: 1.59, level: 0.5, lasts: 0.5 },
    { times: 2.3, level: 0.35, lasts: 0.35 },
  ].map(({ times, level, lasts }) => ({
    x: gain(
      osc("sine", glide(from * times, to * times, fall, seconds, 1.5), seconds),
      perc(0.002, decay * lasts, seconds),
    ),
    gain: level,
  }));
  return filter(mix([low, ...skin]), "hp", 55, 0.7);
}

/**
 * Returns a crack: a click of bright noise over a chirp that drops through
 * the highs in a fiftieth of a second.
 *
 * @param {number} seed
 * @param {number} from Where the chirp starts, in Hz.
 * @param {number} to Where it lands.
 * @returns {Signal}
 */
export function crack(seed, from, to) {
  return mix([
    click(seed, { seconds: 0.006, freq: 1800 }),
    {
      x: gain(
        osc("sine", glide(from, to, 0.02, 0.045, 2), 0.045),
        perc(0.0003, 0.04, 0.045),
      ),
      gain: 0.7,
    },
  ]);
}

/**
 * Returns shards of glass falling away: pings high above the staff, each
 * two partials that disagree, most of them early.
 *
 * @param {number} seed
 * @param {number} count
 * @param {number} seconds
 * @returns {Signal}
 */
function shards(seed, count, seconds) {
  const random = seeded(seed);
  return mix(
    Array.from({ length: count }, () => {
      const share = random() ** 2;
      const freq = 2400 * (7000 / 2400) ** random();
      const ring = 0.03 + 0.06 * random();
      return {
        x: gain(
          modes(
            [
              { freq, decay: ring },
              { freq: freq * 1.47, decay: ring * 0.6, gain: 0.5 },
            ],
            ring * 1.1,
          ),
          points(
            [
              [0, 0],
              [0.0008, 1],
            ],
            ring * 1.1,
          ),
        ),
        at: share * seconds,
        gain: (1 - 0.6 * share) * (0.5 + 0.5 * random()),
      };
    }),
  );
}

/** @type {readonly Recipe[]} */
export const DAMAGE_SOUNDS = [
  {
    name: "shield-up",
    about:
      "The glass shell forms: seven glass bells run up the C chord from C5 to C7 in a fifth of a second, over a hiss that rises with them, and seal on C6 and G6.",
    level: "medium",
    plays: ["shield raised"],
    make: (_take, seed) => {
      const seconds = 0.38;
      const run = [0, 2, 3, 5, 7, 8, 10];
      const bells = mix(
        run.map((step, k) => ({
          x: glass(degree(step), 0.12 + 0.012 * k, seed + k, { attack: 0.004 }),
          at: 0.027 * k,
          gain: 0.5 + 0.06 * k,
        })),
      );
      const seal = mix([
        glass(degree(5), 0.18, seed + 20, { attack: 0.01 }),
        { x: glass(degree(8), 0.16, seed + 21, { attack: 0.01 }), gain: 0.7 },
      ]);
      const hiss = puff(seed + 30, 0.26, {
        freq: glide(2200, 6500, 0.2, 0.26),
        q: 1.5,
        attack: 0.15,
        decay: 0.1,
      });
      return roomed(
        mix([bells, { x: seal, at: 0.19, gain: 0.5 }, { x: hiss, gain: 0.35 }]),
        seconds,
        { decay: 0.3, mix: 0.15 },
      );
    },
  },
  {
    name: "shield-break",
    about:
      "The shell bursts: a pop (a click, a burst near 1.8 kHz and a blip that drops), a driven thump from 150 Hz with a knock, a bell on A5 and E6 that sags, and shards of glass falling away.",
    level: "large",
    plays: ["shield spent on a hit"],
    make: (_take, seed) => {
      const seconds = 0.42;
      const pop = mix([
        click(seed, { seconds: 0.004, freq: 2000 }),
        {
          x: puff(seed + 1, 0.02, {
            freq: 1800,
            q: 1.2,
            attack: 0.0005,
            decay: 0.016,
          }),
          gain: 1.2,
        },
        {
          x: gain(
            osc("sine", glide(950, 380, 0.014, 0.03), 0.03),
            perc(0.0005, 0.026, 0.03),
          ),
          gain: 0.8,
        },
      ]);
      const low = mix([
        unit(thump(150, 62, 0.09, 0.16, 3)),
        {
          x: unit(
            puff(seed + 2, 0.04, {
              freq: 480,
              q: 1.1,
              attack: 0.001,
              decay: 0.035,
              color: "pink",
            }),
          ),
          gain: 0.6,
        },
      ]);
      const shell = mix([
        glass(pitch("A5"), 0.22, seed + 3, { bend: 60 }),
        { x: glass(pitch("E6"), 0.18, seed + 4, { bend: 80 }), gain: 0.7 },
      ]);
      return roomed(
        mix([
          { x: unit(pop), gain: 1 },
          { x: unit(low), gain: 0.36 },
          { x: unit(shell), at: 0.004, gain: 0.4 },
          { x: unit(shards(seed + 5, 16, 0.3)), at: 0.01, gain: 0.4 },
        ]),
        seconds,
        { decay: 0.35, mix: 0.15 },
      );
    },
  },
  {
    name: "pod-hit",
    about:
      "The pod is hit and someone is knocked loose: a click and a driven thud from 190 Hz with a knock, then a brassy tone that falls from E5 to A4 and wobbles ever slower, with a rattle.",
    takes: 2,
    level: "large",
    plays: ["pod hit with someone in tow"],
    make: (_take, seed) => {
      const vary = varied(seeded(seed));
      const seconds = 0.38;
      const thud = mix([
        unit(thump(190 * vary(0.06), 75, 0.08, 0.15, 3)),
        {
          x: unit(
            puff(seed + 1, 0.05, {
              freq: 430 * vary(0.1),
              q: 1,
              attack: 0.001,
              decay: 0.045,
              color: "pink",
            }),
          ),
          gain: 0.7,
        },
        { x: unit(click(seed, { seconds: 0.003, freq: 2000 })), gain: 0.5 },
      ]);
      const rate = 15 * vary(0.08);
      const fall = pitch("A4") / pitch("E5");
      const wobble = gain(
        sungTone(
          (t) =>
            pitch("E5") *
            fall ** Math.min(1, t / 0.24) *
            2 **
              ((170 *
                Math.exp(-t * 5) *
                Math.sin(TAU * (rate * t - 10 * t * t))) /
                1200),
          0.33,
          { index: 1.1 },
        ),
        points(
          [
            [0, 0],
            [0.008, 1],
            [0.12, 0.7],
            [0.32, 0],
          ],
          0.33,
        ),
      );
      return roomed(
        mix([
          { x: unit(thud), gain: 0.75 },
          { x: unit(wobble), at: 0.025, gain: 0.5 },
          {
            x: staticCrackle({
              seconds: 0.2,
              seed: seed + 2,
              count: 6,
              low: 700,
              high: 2600,
              length: 0.006,
              bias: 1.4,
            }),
            at: 0.05,
            gain: 0.4,
          },
        ]),
        seconds,
        { decay: 0.3, mix: 0.14 },
      );
    },
  },
  {
    name: "pod-lost",
    about:
      "The run ends as the pod bursts: a crack, a driven boom from 130 Hz under noise whose low-pass closes, a sung tone falling from E5 to A3 with a slow vibrato, and debris and a few glass tinkles settling in a room.",
    level: "huge",
    plays: ["pod hit with no one in tow"],
    make: (_take, seed) => {
      const seconds = 1.25;
      const boom = mix([
        unit(thump(130, 45, 0.3, 0.5, 4)),
        {
          x: unit(
            drive(
              gain(
                filter(
                  filter(
                    noise("pink", 0.65, seed + 1),
                    "lp",
                    glide(2600, 280, 0.5, 0.65),
                    0.8,
                  ),
                  "hp",
                  160,
                ),
                gain(perc(0.004, 0.6, 0.65), 6),
              ),
              2,
            ),
          ),
          gain: 0.8,
        },
      ]);
      const fall = pitch("A3") / pitch("E5");
      const tone = gain(
        sungTone(
          (t) =>
            pitch("E5") *
            fall ** (Math.min(1, t / 0.8) ** 0.8) *
            2 ** ((14 * Math.sin(TAU * 6 * t)) / 1200),
          0.95,
          { index: 0.8 },
        ),
        points(
          [
            [0, 0],
            [0.04, 1],
            [0.5, 0.6],
            [0.93, 0],
          ],
          0.95,
        ),
      );
      const debris = staticCrackle({
        seconds: 0.95,
        seed: seed + 3,
        count: 24,
        low: 450,
        high: 3500,
        length: 0.014,
        bias: 1.7,
      });
      const burst = drive(
        unit(
          mix([
            { x: unit(crack(seed, 5200, 700)), gain: 0.6 },
            { x: unit(boom), at: 0.01, gain: 0.7 },
            { x: debris, at: 0.09, gain: 0.6 },
          ]),
        ),
        1.5,
      );
      const all = mix([
        burst,
        { x: unit(tone), at: 0.07, gain: 0.3 },
        {
          x: sparkle({
            seconds: 0.6,
            seed: seed + 4,
            count: 6,
            low: 8,
            high: 13,
            ring: 0.09,
          }),
          at: 0.2,
          gain: 0.1,
        },
      ]);
      return roomed(all, seconds, { decay: 0.6, mix: 0.2 });
    },
  },
  {
    name: "guard-end",
    about:
      "The pod can be touched again: one soft sung blip on G5 that sags a little as it dies.",
    level: "tick",
    plays: ["the pod's untouchable time ends"],
    make: () => {
      const seconds = 0.1;
      return roomed(
        gain(
          sungTone(
            glide(pitch("G5"), pitch("G5") * 0.975, 0.08, seconds),
            seconds,
            { index: 0.4 },
          ),
          perc(0.006, 0.08, seconds),
        ),
        seconds,
        { decay: 0.1, mix: 0.07 },
      );
    },
  },
];
