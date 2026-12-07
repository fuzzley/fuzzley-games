// Shared stereo loop primitives for the sector beds and static layers:
// seamless tones, drones, pads, filtered air, spatial placement and room tails.

import {
  SR,
  TAU,
  dB,
  filter,
  gain,
  looped,
  mix,
  noise,
  normalize,
  pitch,
  reverbStereo,
  samples,
  seeded,
} from "@fz/dev/synth";

/** @import { Signal } from "@fz/dev/synth" */

/** @typedef {[Signal, Signal]} Stereo The left ear's samples and the right's. */

/**
 * @typedef {object} DroneTone One tone of a drone, by its place over the drone's root.
 * @property {number} n Its pitch, as a multiple of the root's.
 * @property {number} gain
 * @property {readonly [number, number]} [apart] How many turns more in the loop the fainter twin in each ear makes, which sets how slowly the two beat.
 * @property {number} [swells] How many times it swells in the loop.
 * @property {number} [depth] How far it falls between swells: 0 not at all, 1 to nothing.
 * @property {number} [sharp] How briefly it swells: 1 is as long up as down, 2 and above is mostly down, so the tone comes and goes.
 * @property {readonly [number, number]} [turn] Where in a swell each ear starts, in turns; apart, the tone drifts from ear to ear.
 */

/**
 * @typedef {object} Held One held note of a pad.
 * @property {string} note Its name, such as "G2".
 * @property {number} gain
 * @property {readonly [number, number]} [span] When it sounds, from the start of its coming to the end of its going, in seconds, an end past the loop's wrapping round to the loop's start; the whole loop unless given.
 * @property {number} [swells] How many times it swells in the loop.
 * @property {number} [depth] How far it falls between swells: 0 not at all, 1 to nothing.
 * @property {readonly [number, number]} [turn] Where in a swell each ear starts, in turns.
 * @property {readonly [number, number]} [lean] How loud it is in each ear, 1 in both unless given.
 */

/**
 * @typedef {object} Moment A sound that happens now and then in a loop.
 * @property {Signal} x
 * @property {number} at When it starts, in seconds.
 * @property {number} where Its place between the ears, from -1, the left, to 1, the right.
 * @property {number} db The level of its loudest sample, in dB below full scale.
 */

/** A sector's bed, in seconds. */
export const BED = 16;

/** A layer over a bed, in seconds: four bars at 120 beats a minute. */
export const LAYER = 8;

/** A bed whose harmony drifts, in seconds: four of the layers' loops. */
export const DRIFT = 32;

/**
 * Returns a tone that loops: one that turns a whole number of times in the
 * loop, and swells and falls a whole number of times too.
 *
 * @param {number} turns How many times it turns in the loop.
 * @param {number} seconds The loop's length.
 * @param {{ swells?: number, depth?: number, sharp?: number, turn?: number, phase?: number }} [how] Its swells, as a `DroneTone`'s, and where the tone itself starts, in turns.
 * @returns {Signal}
 */
function tone(
  turns,
  seconds,
  { swells = 1, depth = 0, sharp = 1, turn = 0, phase = 0 } = {},
) {
  const out = new Float64Array(samples(seconds));
  for (let i = 0; i < out.length; i++) {
    const share = i / out.length;
    const swell = 0.5 - 0.5 * Math.cos(TAU * (swells * share + turn));
    const level = 1 - depth * (1 - swell ** sharp);
    out[i] = level * Math.sin(TAU * (turns * share + phase));
  }
  return out;
}

/**
 * Returns a drone in stereo: each partial a tone in both ears with a
 * fainter twin beside it, a few turns apart and other in each ear, so it
 * beats slowly and never the same in both, and swells in each ear in its
 * own time.
 *
 * @param {number} root The pitch its partials are multiples of, in Hz.
 * @param {readonly DroneTone[]} partials
 * @param {number} seconds The loop's length.
 * @param {number} seed
 * @param {number} [twin] How loud the twins are against their tones.
 * @returns {Stereo}
 */
export function drone(root, partials, seconds, seed, twin = 0.45) {
  const random = seeded(seed);
  const base = Math.round(root * seconds);
  const ears = [0, 1].map((ear) =>
    mix(
      partials.flatMap(
        ({
          n,
          gain: level,
          apart = [1, -1],
          swells = 1,
          depth = 0,
          sharp = 1,
          turn = [0, 0],
        }) => [
          {
            x: tone(base * n, seconds, {
              swells,
              depth,
              sharp,
              turn: turn[ear] ?? 0,
            }),
            gain: level,
          },
          {
            x: tone(base * n + (apart[ear] ?? 0), seconds, {
              swells,
              depth,
              sharp,
              turn: turn[ear] ?? 0,
              phase: random(),
            }),
            gain: level * twin,
          },
        ],
      ),
    ),
  );
  return /** @type {Stereo} */ (ears);
}

/**
 * Returns noise that loops, through a band that moves and at a level that
 * moves, each as far through the loop asks.
 *
 * @param {"white" | "pink" | "brown"} color
 * @param {number} seconds The loop's length.
 * @param {number} seed
 * @param {{ cutoff: (share: number) => number, q: number, level: (share: number) => number, top?: number }} how The band's middle and width, the level, and a pitch in Hz above which the air is dulled, if it should be.
 * @returns {Signal}
 */
export function air(color, seconds, seed, { cutoff, q, level, top }) {
  const overlap = 0.5;
  const n = samples(seconds);
  const raw = noise(color, seconds + overlap, seed);
  const band = filter(
    top === undefined ? raw : filter(raw, "lp", top, 0.6),
    "bp",
    (t) => cutoff(((((t - overlap) / seconds) % 1) + 1) % 1),
    q,
  );
  return looped(band, seconds, overlap).map((v, i) => v * level(i / n));
}

/**
 * Returns a slow wandering between about -1 and 1, as far through a loop
 * asks: swells of 1, 2, 3 and 5 turns in the loop, each started where the
 * seed says, so no stretch of the loop repeats another.
 *
 * @param {number} seed
 * @returns {(share: number) => number}
 */
export function wander(seed) {
  const random = seeded(seed);
  const parts = [
    { turns: 1, depth: 0.45 },
    { turns: 2, depth: 0.3 },
    { turns: 3, depth: 0.25 },
    { turns: 5, depth: 0.15 },
  ].map((part) => ({ ...part, phase: random() }));
  return (share) => {
    let sum = 0;
    for (const { turns, depth, phase } of parts)
      sum += depth * Math.sin(TAU * (turns * share + phase));
    return sum / 1.15;
  };
}

/**
 * Returns a pad in stereo: held notes that come and go over seconds, each a
 * tone with a few harmonics that fall away quickly and none above a
 * ceiling, so nothing in it is bright. Beside each is a faint twin a turn
 * or two apart in the loop, the other way in each ear, which moves it
 * between the ears more slowly than a beat is heard.
 *
 * @param {readonly Held[]} notes
 * @param {number} seconds The loop's length.
 * @param {number} seed
 * @param {{ harmonics: ReadonlyArray<number>, top: number, edge: number, twin?: number }} how The level of each harmonic from the note itself up, the pitch in Hz no harmonic passes, the seconds a note takes to come and to go, and how loud the twins are against their tones.
 * @returns {Stereo}
 */
export function pad(
  notes,
  seconds,
  seed,
  { harmonics, top, edge, twin = 0.25 },
) {
  const n = samples(seconds);
  const random = seeded(seed);
  /** @type {Stereo} */
  const ears = [new Float64Array(n), new Float64Array(n)];
  const fade = samples(edge);
  for (const held of notes) {
    const { span, swells = 1, depth = 0, turn = [0, 0], lean = [1, 1] } = held;
    const freq = pitch(held.note);
    const turns = Math.round(freq * seconds);
    const start = span ? Math.round(span[0] * SR) : 0;
    const length = span ? Math.round((span[1] - span[0]) * SR) : n;
    const weights = harmonics.filter((_, k) => freq * (k + 1) <= top);
    ears.forEach((out, ear) => {
      const apart = (ear === 0 ? 1 : -1) * (1 + Math.floor(random() * 2));
      const phases = weights.map(() => random());
      const level = held.gain * (lean[ear] ?? 1);
      for (let k = 0; k < length; k++) {
        const i = (start + k) % n;
        const share = i / n;
        const here = span ? Math.min(1, Math.min(k, length - k) / fade) : 1;
        const swell =
          1 -
          depth *
            (0.5 + 0.5 * Math.cos(TAU * (swells * share + (turn[ear] ?? 0))));
        let sum = 0;
        for (let h = 0; h < weights.length; h++) {
          const at = turns * (h + 1);
          sum +=
            (weights[h] ?? 0) *
            (Math.sin(TAU * at * share) +
              twin * Math.sin(TAU * ((at + apart) * share + (phases[h] ?? 0))));
        }
        out[i] =
          (out[i] ?? 0) +
          level * (0.5 - 0.5 * Math.cos(Math.PI * here)) * swell * sum;
      }
    });
  }
  return ears;
}

/**
 * Returns a sound folded into a loop: whatever runs past the loop's end is
 * laid back over its start, as it would sound the next time round.
 *
 * @param {Signal} x
 * @param {number} seconds The loop's length.
 * @returns {Signal}
 */
function folded(x, seconds) {
  const out = new Float64Array(samples(seconds));
  for (let i = 0; i < x.length; i++)
    out[i % out.length] = (out[i % out.length] ?? 0) + (x[i] ?? 0);
  return out;
}

/**
 * Returns a sound placed between the ears, at an even loudness wherever it
 * sits.
 *
 * @param {Signal} x
 * @param {number} where From -1, the left, to 1, the right.
 * @returns {Stereo}
 */
function placed(x, where) {
  const angle = ((where + 1) * Math.PI) / 4;
  return [gain(x, Math.cos(angle)), gain(x, Math.sin(angle))];
}

/**
 * Returns stereo layers summed.
 *
 * @param {readonly Stereo[]} layers
 * @returns {Stereo}
 */
export function together(layers) {
  return [
    mix(layers.map(([left]) => left)),
    mix(layers.map(([, right]) => right)),
  ];
}

/**
 * Returns the level of air that comes and goes with a slow wander: nothing
 * for the lower half of the wander's swing, then a gentle swell, so the air
 * is gone between its breaths and no steady hiss is left under a bed.
 *
 * @param {number} swing The wander's value, about -1 to 1.
 * @returns {number} From 0 to 1.
 */
export function comeAndGo(swing) {
  const open = Math.max(0, (0.5 + 0.5 * swing - 0.48) / 0.52);
  return open * open;
}

/**
 * Returns a stereo layer brought to a level: the loudness of its two ears
 * together over the whole loop, so a bed's mix is written down in decibels.
 *
 * @param {Stereo} x
 * @param {number} db Its level, in dB below full scale.
 * @returns {Stereo}
 */
export function leveled([left, right], db) {
  let sum = 0;
  for (const ear of [left, right])
    for (let i = 0; i < ear.length; i++) sum += (ear[i] ?? 0) ** 2;
  const scale = dB(db) / Math.sqrt(sum / (left.length + right.length));
  return [gain(left, scale), gain(right, scale)];
}

/**
 * Returns a loop of sounds that happen now and then, each at its time, its
 * place and its level, with whatever rings past the loop's end folded back
 * onto its start.
 *
 * @param {readonly Moment[]} events
 * @param {number} seconds The loop's length.
 * @returns {Stereo}
 */
export function strewn(events, seconds) {
  return together(
    events.map(({ x, at, where, db }) =>
      placed(folded(mix([{ x: normalize(x, db), at }]), seconds), where),
    ),
  );
}

/**
 * Returns a loop in a room that loops with it: the room's tail in each ear,
 * folded back onto the loop's start, under the loop itself.
 *
 * @param {Stereo} x
 * @param {number} seconds The loop's length.
 * @param {{ decay: number, mix: number, damp?: number, size?: number }} how
 * @returns {Stereo}
 */
export function roomed(
  [left, right],
  seconds,
  { decay, mix: wet, damp = 0.5, size = 1.4 },
) {
  const middle = mix([
    { x: left, gain: 0.5 },
    { x: right, gain: 0.5 },
  ]);
  // The synth's room hands back the sound with its tail; taking the sound
  // away again leaves the tail alone, to fold.
  const tails = reverbStereo(middle, { decay, mix: 1, damp, size }).map((ear) =>
    folded(
      ear.map((v, i) => v - (middle[i] ?? 0)),
      seconds,
    ),
  );
  return [
    mix([left, { x: /** @type {Signal} */ (tails[0]), gain: wet }]),
    mix([right, { x: /** @type {Signal} */ (tails[1]), gain: wet }]),
  ];
}
