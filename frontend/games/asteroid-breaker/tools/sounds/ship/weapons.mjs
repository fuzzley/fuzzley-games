// The pod's four weapons and the burst tail: dry, quiet shots heard many
// times a second.

import {
  drive,
  filter,
  fit,
  fm,
  gain,
  glide,
  mix,
  modes,
  osc,
  perc,
  pitch,
  points,
  seeded,
} from "@fz/dev/synth";
import { click, puff, roomOf, roomed, varied } from "../ship_parts.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/**
 * Returns a bolt, the body of a shot: a soft tone, a triangle with a little
 * grit, that drops in pitch as it dies.
 *
 * @param {number} from Where its pitch starts, in Hz.
 * @param {number} to Where it lands.
 * @param {number} seconds
 * @param {number} [grit] How rich the tone is.
 * @returns {Signal}
 */
function bolt(from, to, seconds, grit = 0.5) {
  const freq = glide(from, to, seconds * 0.7, seconds, 2);
  return gain(
    mix([
      { x: osc("tri", freq, seconds), gain: 0.7 },
      { x: fm(freq, 1, grit, seconds), gain: 0.4 },
    ]),
    perc(0.0015, seconds * 0.9, seconds),
  );
}

/**
 * Returns the gun's shot before it is cut to length: a bolt driven warm, a
 * tick of hiss at its start and a breath of air behind it.
 *
 * @param {number} seed
 * @returns {Signal}
 */
function gunShot(seed) {
  const vary = varied(seeded(seed));
  const body = bolt(1850 * vary(0.07), 620 * vary(0.07), 0.085 * vary(0.12));
  const air = puff(seed + 2, 0.07, {
    freq: 2300 * vary(0.15),
    q: 0.9,
    attack: 0.004,
    decay: 0.05,
  });
  return filter(
    mix([
      { x: drive(body, 1.6), gain: 1 },
      { x: click(seed + 1, { seconds: 0.003, freq: 3200 }), gain: 0.2 },
      { x: air, gain: 0.5 },
    ]),
    "lp",
    5200,
  );
}

/** @type {readonly Recipe[]} */
export const WEAPON_SOUNDS = [
  {
    name: "shot-gun",
    about:
      "The plain gun, seven times a second: a soft triangle pew falling from about 1.9 kHz to 600 Hz, a tick of hiss at its start and a breath of air, dry.",
    takes: 5,
    level: "tick",
    plays: ["fired (the gun)"],
    make: (_take, seed) => fit(gunShot(seed), 0.1),
  },
  {
    name: "shot-tail",
    about:
      "Once, as a burst of fire stops: the last shot heard again off a wall, dull and soft, and the small room's tail after it, so the shots themselves can stay dry.",
    takes: 3,
    level: "tick",
    plays: ["fire let go after a burst"],
    make: (_take, seed) => {
      const vary = varied(seeded(seed));
      const far = gain(
        filter(gunShot(seed), "lp", 2200 * vary(0.12)),
        points(
          [
            [0, 0],
            [0.009, 1],
          ],
          0.1,
        ),
      );
      const tail = roomOf(far, { decay: 0.2 * vary(0.1), damp: 0.55 });
      return fit(
        mix([
          { x: far, gain: 0.5 },
          { x: tail, gain: 0.8 },
        ]),
        0.27,
      );
    },
  },
  {
    name: "shot-spread",
    about:
      "The Spread's three bolts at once: three pews a few milliseconds and a few hundred hertz apart over a low-passed saw, with a wider breath of air, dry.",
    takes: 4,
    level: "tick",
    plays: ["fired (the Spread)"],
    make: (_take, seed) => {
      const vary = varied(seeded(seed));
      const bolts = mix(
        [0, 1, 2].map((k) => ({
          x: bolt(
            (1750 - 270 * k) * vary(0.06),
            (610 - 95 * k) * vary(0.06),
            0.1 * vary(0.1),
          ),
          at: 0.006 * k * vary(0.3),
          gain: 0.4 - 0.05 * k,
        })),
      );
      const under = gain(
        filter(
          osc("saw", glide(880, 300, 0.07, 0.11, 2), 0.11),
          "lp",
          1700,
          0.8,
        ),
        perc(0.002, 0.1, 0.11),
      );
      const air = puff(seed + 2, 0.1, {
        freq: 1900 * vary(0.15),
        q: 0.6,
        attack: 0.005,
        decay: 0.08,
      });
      return fit(
        filter(
          mix([
            { x: drive(bolts, 2), gain: 1 },
            { x: under, gain: 0.3 },
            { x: click(seed + 1, { seconds: 0.004, freq: 2800 }), gain: 0.25 },
            { x: air, gain: 0.6 },
          ]),
          "lp",
          5000,
        ),
        0.13,
      );
    },
  },
  {
    name: "shot-rapid",
    about:
      "The Rapid's shot, fourteen times a second: a lighter, higher pew from about 2.4 kHz to 1 kHz, shorter and purer, with less air, dry.",
    takes: 5,
    level: "tick",
    plays: ["fired (the Rapid)"],
    make: (_take, seed) => {
      const vary = varied(seeded(seed));
      const body = bolt(
        2400 * vary(0.06),
        1020 * vary(0.06),
        0.055 * vary(0.1),
        0.3,
      );
      const air = puff(seed + 2, 0.04, {
        freq: 3000 * vary(0.12),
        q: 1,
        attack: 0.002,
        decay: 0.03,
      });
      return fit(
        filter(
          mix([
            { x: drive(body, 1.3), gain: 1 },
            { x: click(seed + 1, { seconds: 0.002, freq: 3600 }), gain: 0.12 },
            { x: air, gain: 0.3 },
          ]),
          "lp",
          5500,
        ),
        0.064,
      );
    },
  },
  {
    name: "shot-lance",
    about:
      "The Lance's needle: a clean tone falling fast from 3.5 kHz onto G6 and ringing there, with two thin metal partials over it as its edge and a faint trail of air.",
    takes: 3,
    level: "small",
    plays: ["fired (the Lance)"],
    make: (_take, seed) => {
      const vary = varied(seeded(seed));
      const seconds = 0.17;
      const land = pitch("G6");
      const freq = glide(
        3500 * vary(0.05),
        land,
        0.04 * vary(0.1),
        seconds,
        1.6,
      );
      const needle = gain(
        mix([
          { x: osc("sine", freq, seconds), gain: 0.8 },
          {
            x: fm(freq, 2, glide(0.9, 0.2, 0.06, seconds), seconds),
            gain: 0.25,
          },
        ]),
        perc(0.001, 0.16 * vary(0.1), seconds),
      );
      const edge = modes(
        [
          { freq: land * 1.004, decay: 0.15, gain: 0.5, phase: 0.25 },
          { freq: land * 2.76 * vary(0.01), decay: 0.1, gain: 0.15 },
          { freq: land * 4.07 * vary(0.01), decay: 0.045, gain: 0.07 },
        ],
        seconds,
      );
      const air = puff(seed + 2, 0.1, {
        freq: 4600,
        q: 1.2,
        attack: 0.002,
        decay: 0.07,
      });
      return roomed(
        mix([
          needle,
          { x: edge, gain: 0.5 },
          { x: click(seed + 1, { seconds: 0.002, freq: 4000 }), gain: 0.15 },
          { x: air, gain: 0.1 },
        ]),
        seconds,
        { decay: 0.12, mix: 0.07 },
      );
    },
  },
];
