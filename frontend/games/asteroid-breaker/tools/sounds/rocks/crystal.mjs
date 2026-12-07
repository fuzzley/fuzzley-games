// Crystal breaks: C-E-G chime chords, pitched crunches and rising shard pings.

import {
  between,
  crack,
  crackle,
  gain,
  mix,
  modes,
  near,
  noise,
  perc,
  pitch,
  resonate,
  reverb,
  scatter,
  seeded,
  unit,
} from "@fz/dev/synth";
import { bell } from "../chain.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/**
 * Returns a crystal's chime at a note: the note itself, a hum an octave
 * under it that outlasts it, partials at two, three and four times it that
 * die sooner, and a twin of the note a few Hz off, so it shimmers.
 *
 * @param {number} note In Hz.
 * @param {number} ring The seconds it rings.
 * @param {number} seed
 * @returns {Signal}
 */
function chime(note, ring, seed) {
  const random = seeded(seed);
  return modes(
    [
      { freq: note / 2, decay: ring, gain: 0.2 },
      { freq: note, decay: ring * 0.85 },
      {
        freq: note + 5 + 3 * random(),
        decay: ring * 0.8,
        gain: 0.35,
        phase: 0.25,
      },
      { freq: note * 2.003, decay: ring * 0.5, gain: 0.42, phase: random() },
      { freq: note * 3.008, decay: ring * 0.3, gain: 0.2, phase: random() },
      { freq: note * 4.03, decay: ring * 0.18, gain: 0.1, phase: random() },
      { freq: note * 5.43, decay: ring * 0.1, gain: 0.07, phase: random() },
    ],
    ring * 1.1,
  );
}

/**
 * What a crystal of each size breaks with: the chord each take chimes, its
 * lead note first, the seconds it rings, and its shards, the notes they
 * ping at, how many and over how long. Every note is C, E or G.
 */
const CRYSTAL = {
  medium: {
    chords: [
      ["G5", "C6", "E6"],
      ["E5", "G5", "C6"],
    ],
    ring: 0.42,
    shards: ["G6", "C7", "E7", "G7"],
    count: 7,
    spray: 0.26,
  },
  large: {
    chords: [
      ["C5", "E5", "G5"],
      ["C5", "G5", "E6"],
    ],
    ring: 0.5,
    shards: ["E6", "G6", "C7", "E7", "G7"],
    count: 11,
    spray: 0.34,
  },
};

/**
 * Returns a crystal breaking: a soft tick, a chord of chimes struck within
 * a blink of each other, a crunch of noise rung at the shards' own notes,
 * and the shards pinging up the chord as they scatter, with specks of air.
 *
 * @param {"medium" | "large"} size
 * @param {number} take
 * @param {number} seed
 * @returns {Signal}
 */
function crystal(size, take, seed) {
  const c = CRYSTAL[size];
  const random = seeded(seed);
  const ring = c.ring * near(random, 0.12);
  const chord = c.chords[take % c.chords.length] ?? [];
  const shards = c.shards.map(pitch);
  const crunch = resonate(
    gain(noise("white", 0.03, seed + 4), perc(0.0003, 0.03, 0.03)),
    shards.flatMap((freq) => [
      { freq, decay: 0.05 },
      { freq: freq * 2.003, decay: 0.03, gain: 0.5 },
    ]),
    0.06,
  );
  return reverb(
    mix([
      {
        x: crack({ seed: seed + 1, snaps: 1, low: 4000, high: 9000 }),
        gain: 0.3,
      },
      ...chord.map((name, k) => ({
        x: chime(pitch(name), ring * (1 - 0.12 * k), seed + 10 + k),
        at: k * (0.009 + 0.004 * random()),
        gain: k === 0 ? 1 : 0.6 - 0.1 * k,
      })),
      { x: unit(crunch), gain: 0.3 },
      {
        x: scatter({
          count: c.count + Math.round(random() * 2 - 1),
          seconds: c.spray * near(random, 0.15),
          seed: seed + 3,
          bias: 1.3,
          grain: (i, r) =>
            bell(
              shards[Math.floor(r() * shards.length)] ?? 2093,
              between(r, 0.08, 0.16),
              seed + 20 + i,
            ),
          level: (share) => 0.5 - 0.3 * share,
        }),
        at: 0.03,
      },
      {
        x: crackle({
          count: c.count * 2,
          seconds: c.spray,
          seed: seed + 5,
          low: 6000,
          high: 11000,
          bias: 1.2,
        }),
        at: 0.02,
        gain: 0.2,
      },
    ]),
    { decay: 0.4, mix: 0.14, damp: 0.25 },
  );
}

/** @type {readonly Recipe[]} */
export const CRYSTAL_SOUNDS = [
  .../** @type {const} */ (["medium", "large"]).map((size) => ({
    name: `break-crystal-${size}`,
    about: `A ${size} crystal breaks and drops its pickup: a chord of chimes on C, E and G, a crunch rung at the same notes, and shards pinging up the chord.`,
    takes: 2,
    level: size,
    plays: [`broken (crystal, ${size})`],
    make: (/** @type {number} */ take, /** @type {number} */ seed) =>
      crystal(size, take, seed),
  })),
];
