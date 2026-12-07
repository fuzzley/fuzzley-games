// The pod's engine and dash sounds: thrust loop, start and stop tails,
// dash whoosh and dash-ready chime.

import {
  TAU,
  comb,
  drive,
  filter,
  fit,
  gain,
  glide,
  looped,
  mix,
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
  curve,
  glass,
  roomed,
  sparkle,
  sungTone,
  varied,
} from "../ship_parts.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/** How long the engine's loops are, in seconds. */
const LOOP = 2;

/** The stretch past its loop each engine is made for, which fades into its own start. */
const OVERLAP = 0.25;

/**
 * Returns a breath for a loop, a wobble about 1: slow sines, each a whole
 * number of cycles a loop long and at a phase of its own, the faster the
 * weaker, so it swells unevenly and still meets itself at the loop's end.
 *
 * @param {number} seed
 * @param {{ from?: number, to?: number, depth?: number }} [how]
 *   The fewest and the most cycles a loop among its sines, and how far it
 *   strays from 1, as a root mean square.
 * @returns {(t: number) => number}
 */
function breath(seed, { from = 2, to = 12, depth = 0.22 } = {}) {
  const random = seeded(seed);
  /** @type {{ rate: number, level: number, phase: number }[]} */
  const sines = [];
  let power = 0;
  for (let cycles = from; cycles <= to; cycles++) {
    const level = 1 / Math.sqrt(cycles);
    sines.push({ rate: cycles / LOOP, level, phase: random() });
    power += (level * level) / 2;
  }
  const scale = depth / Math.sqrt(power);
  return (t) =>
    Math.max(
      0.25,
      1 +
        scale *
          sines.reduce(
            (sum, { rate, level, phase }) =>
              sum + level * Math.sin(TAU * (rate * t + phase)),
            0,
          ),
    );
}

/**
 * Returns the engine's burn, longer than its loop by the overlap: a band of
 * brown noise from 250 to 600 Hz driven thick, which is its body, and pink
 * noise under a low-pass, which is its rush, both swelling and dulling
 * together as it breathes, with next to nothing above 3 kHz. Nothing in it
 * has a pitch, and every wobble runs whole cycles a loop.
 *
 * @param {number} seed
 * @param {number} [depth] How deep it breathes, as its breath's root mean square about 1.
 * @returns {Signal}
 */
function burn(seed, depth = 0.22) {
  const all = LOOP + OVERLAP;
  const breathing = curve(breath(seed + 9, { depth }), all);
  const body = filter(
    drive(
      gain(
        filter(
          noise("brown", all, seed + 1),
          "bp",
          (t) =>
            400 +
            90 * Math.sin(TAU * 0.5 * t + 0.7) +
            50 * Math.sin(TAU * 1.5 * t),
          0.9,
        ),
        breathing.map((swell) => 5 * swell),
      ),
      2.5,
    ),
    "lp",
    1400,
  );
  const open = curve(
    (t) =>
      850 + 200 * Math.sin(TAU * 0.5 * t) + 110 * Math.sin(TAU * 1.5 * t + 1.3),
    all,
  );
  const rush = filter(
    noise("pink", all, seed),
    "lp",
    open.map((cutoff, i) => cutoff * (0.7 + 0.3 * (breathing[i] ?? 1))),
    0.8,
  );
  return filter(
    filter(
      gain(
        mix([
          { x: unit(body), gain: 1 },
          { x: unit(rush), gain: 0.55 },
        ]),
        breathing,
      ),
      "lp",
      2600,
    ),
    "hp",
    150,
  );
}

/** @type {readonly Recipe[]} */
export const FLIGHT_SOUNDS = [
  {
    name: "thrust",
    about:
      "The engine while thrust is held, a loop of 2 s: a burn (a band of brown noise from 250 to 600 Hz driven thick, over pink noise under a low low-pass, breathing slowly) through a comb fed back upside down, which rings as a stopped pipe does, on a pitch and its odd multiples, the pitch wandering between 225 and 515 Hz all through the loop and never resting on a note. Chosen by ear from three: a plain burner, this throat, and a purr.",
    level: "tick",
    loop: true,
    plays: ["thrust held"],
    make: () => {
      // The seed it was heard and chosen at, when it was one of three, so
      // the loop kept is the very loop that was picked.
      const seed = 2143847816;
      // Three wobbles of whole cycles a loop, so the throat comes round with
      // it; the quickest keeps it moving where the slower two turn back.
      const throat = (/** @type {number} */ t) =>
        340 *
        2 **
          (0.36 * Math.sin(TAU * 0.5 * t + 0.3) +
            0.18 * Math.sin(TAU * 1.5 * t + 1.9) +
            0.06 * Math.sin(TAU * 3.5 * t + 0.5));
      // A shallow breath, as the throat moves its level too.
      const hollow = comb(burn(seed, 0.14), (t) => 1 / (2 * throat(t)), -0.7, {
        damp: 0.3,
        mix: 0.6,
      });
      return looped(filter(hollow, "hp", 150), LOOP, OVERLAP);
    },
  },
  {
    name: "thrust-start",
    about:
      "Thrust pressed: a puff of ignition, noise in a band that opens from 500 Hz to 1.6 kHz over a small driven tone that rises.",
    level: "tick",
    plays: ["thrust pressed"],
    make: (_take, seed) => {
      const seconds = 0.13;
      const air = gain(
        filter(
          noise("pink", seconds, seed),
          "bp",
          glide(500, 1600, 0.08, seconds),
          1,
        ),
        points(
          [
            [0, 0],
            [0.012, 1],
            [0.05, 0.5],
            [0.125, 0],
          ],
          seconds,
        ),
      );
      const whump = drive(
        gain(
          osc("sine", glide(240, 440, 0.06, 0.09), 0.09),
          perc(0.004, 0.08, 0.09),
        ),
        2.5,
      );
      return fit(
        filter(
          mix([
            { x: unit(air), gain: 1 },
            { x: whump, gain: 0.25 },
            { x: click(seed + 1, { seconds: 0.002, freq: 2500 }), gain: 0.1 },
          ]),
          "hp",
          200,
        ),
        seconds,
      );
    },
  },
  {
    name: "thrust-stop",
    about:
      "Thrust let go: the burn's tail, noise under a low-pass that closes from 1.8 kHz to 400 Hz with a flutter that slows, and a faint tone that falls.",
    level: "tick",
    plays: ["thrust let go"],
    make: (_take, seed) => {
      const seconds = 0.19;
      const dying = points(
        [
          [0, 0.9],
          [0.015, 1],
          [0.18, 0],
        ],
        seconds,
        1.4,
      );
      const air = mix([
        filter(
          noise("pink", seconds, seed),
          "lp",
          glide(1800, 400, 0.16, seconds),
          0.9,
        ),
        {
          x: filter(
            noise("pink", seconds, seed + 1),
            "bp",
            glide(1100, 450, 0.16, seconds),
            1.2,
          ),
          gain: 0.8,
        },
      ]);
      // The flutter's rate falls from 13 Hz to 5 as the burn dies.
      const flutter = (/** @type {number} */ t) =>
        1 + 0.22 * Math.sin(TAU * (13 * t - 21 * t * t));
      const tone = drive(
        osc("sine", glide(380, 200, 0.16, seconds), seconds),
        2,
      );
      return fit(
        gain(
          gain(
            filter(
              mix([
                { x: unit(air), gain: 1 },
                { x: tone, gain: 0.1 },
              ]),
              "hp",
              200,
            ),
            flutter,
          ),
          dying,
        ),
        seconds,
      );
    },
  },
  {
    name: "dash",
    about:
      "The dash: a whoosh, pink noise in a band swept up from 450 Hz to 3.6 kHz, with a sung tone rising two octaves from G4 inside it and a few glass pings at its end.",
    takes: 2,
    level: "medium",
    plays: ["dashed"],
    make: (_take, seed) => {
      const vary = varied(seeded(seed));
      const seconds = 0.28;
      const sweep = 0.19 * vary(0.1);
      // It starts a quarter open, so the press is heard at once.
      const swell = points(
        [
          [0, 0.25],
          [sweep * 0.35, 1],
          [sweep * 0.85, 0.7],
          [sweep * 1.3, 0],
        ],
        seconds,
      );
      const band = glide(450 * vary(0.08), 3600 * vary(0.08), sweep, seconds);
      const rush = mix([
        unit(
          filter(
            filter(noise("pink", seconds, seed), "bp", band, 1.3),
            "bp",
            band,
            1.3,
          ),
        ),
        {
          x: filter(
            noise("white", seconds, seed + 1),
            "bp",
            glide(2000, 7000, sweep, seconds),
            0.8,
          ),
          gain: 0.06,
        },
      ]);
      const rise = sungTone(
        glide(pitch("G4"), pitch("G6"), sweep * 1.1, seconds),
        seconds,
        { index: 0.6 },
      );
      const glint = sparkle({
        seconds: 0.09,
        seed: seed + 2,
        count: 5,
        low: 10,
        high: 14,
        ring: 0.06,
        bias: 1,
      });
      return roomed(
        mix([
          { x: gain(rush, swell), gain: 1 },
          { x: gain(rise, swell), gain: 0.3 },
          { x: glint, at: sweep * 0.85, gain: 0.22 },
          { x: click(seed + 3, { seconds: 0.003, freq: 1800 }), gain: 0.25 },
        ]),
        seconds,
        { decay: 0.2, mix: 0.1 },
      );
    },
  },
  {
    name: "dash-ready",
    about:
      "The dash has charged again: a soft tick and a small glass bell on G6, quiet, as it comes round every few seconds.",
    level: "tick",
    plays: ["dash recharged"],
    make: (_take, seed) =>
      roomed(
        mix([
          glass(pitch("G6"), 0.11, seed, { bright: 0.7 }),
          {
            x: filter(
              click(seed + 1, { seconds: 0.002, freq: 1500 }),
              "lp",
              4000,
            ),
            gain: 0.25,
          },
        ]),
        0.15,
        { decay: 0.12, mix: 0.08 },
      ),
  },
];
