// The fur's sounds: a cut, a dye and a pattern, the static rising a level
// to each of Soft, Fluffy and Frizzy and going down one, the hum of a
// finger held on the fuzzball, and an idle spark.

import {
  filter,
  fit,
  gain,
  glide,
  mix,
  noise,
  osc,
  pitch,
  scatter,
  unit,
} from "@fz/dev/synth";
import {
  click,
  laid,
  plucked,
  puff,
  ramp,
  softBell,
  softSquare,
  swelled,
  swish,
} from "./voices.mjs";

/** @import { Recipe } from "../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/**
 * Returns static crackle at full scale: tiny bursts of noise at seeded
 * moments, each of its own length and loudness, through a narrow band.
 *
 * @param {number} seconds
 * @param {number} count How many bursts.
 * @param {number} lean Above 1, it crowds them toward its end.
 * @param {number} seed
 * @returns {Signal}
 */
function crackle(seconds, count, lean, seed) {
  const ticks = scatter({
    count,
    seconds: seconds - 0.016,
    seed,
    bias: 1 / lean,
    grain: (_, random) => {
      const burst = noise(
        "white",
        0.006 + 0.008 * random(),
        Math.floor(random() * 2 ** 32),
      );
      return gain(plucked(burst, 0.0007), 0.35 + 0.65 * random());
    },
  });
  const narrow = filter(fit(ticks, seconds), "bp", 2600, 1.2);
  return unit(filter(narrow, "lp", 4000, 0.7));
}

/**
 * Returns static rising one level: crackle over a hum that climbs from one
 * pitch to another, in Hz, and lands on it with a bell.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} seconds
 * @param {number} ticks How many bursts of crackle.
 * @param {number} seed
 * @returns {Signal}
 */
function chargeUp(from, to, seconds, ticks, seed) {
  const rise = seconds * 0.55;
  const buzz = softSquare(glide(from, to, rise, seconds), seconds);
  const hum = filter(buzz, "lp", glide(900, 1700, rise, seconds), 0.7);
  return laid(seconds, [
    { x: swelled(hum, rise * 0.8, seconds * 0.35), gain: 0.35 },
    { x: softBell(to, seconds - rise), at: rise, gain: 0.5 },
    { x: crackle(rise + 0.05, ticks, 1.4, seed), gain: 0.7 },
  ]);
}

/**
 * Returns one scissor close: a short rising hiss that ends in a click.
 *
 * @param {number} seed
 * @returns {Signal}
 */
function snip(seed) {
  return laid(0.04, [
    { x: swish(2000, 3400, 0.028, 2.5, 0.5, seed), gain: 0.9 },
    { x: click(3000, 0.018, seed + 1), at: 0.022, gain: 0.8 },
  ]);
}

/**
 * Returns a bloop: a sine that falls, then turns up as a bubble's plop
 * does, each pitch in Hz.
 *
 * @param {number} from
 * @param {number} low The pitch it falls to.
 * @param {number} lift The pitch the plop ends on.
 * @param {number} seconds
 * @returns {Signal}
 */
function bloop(from, low, lift, seconds) {
  const fallEnds = seconds * 0.6;
  const liftEnds = seconds * 0.85;
  /**
   * Returns the bloop's pitch at a time, moving by equal ratios in equal
   * times, as a pitch does.
   *
   * @param {number} t
   * @returns {number}
   */
  const bend = (t) =>
    t < fallEnds
      ? from * (low / from) ** (t / fallEnds)
      : low *
        (lift / low) ** Math.min(1, (t - fallEnds) / (liftEnds - fallEnds));
  return swelled(osc("sine", bend, seconds), 0.008, seconds * 0.3);
}

/**
 * The fur's recipes, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  // Two scissor closes and a puff of fluff.
  {
    name: "cut",
    seconds: 0.245,
    rms: -24.5,
    make: () =>
      laid(0.235, [
        { x: snip(34), gain: 0.8 },
        { x: snip(36), at: 0.09, gain: 0.9 },
        { x: puff(0.1, 38), at: 0.135, gain: 0.5 },
      ]),
  },
  // One bloop falling from G5.
  {
    name: "dye",
    seconds: 0.2,
    rms: -21,
    make: () => bloop(pitch("G5"), pitch("G4"), pitch("D5"), 0.19),
  },
  // Two bloops, the second higher.
  {
    name: "pattern",
    seconds: 0.245,
    rms: -22,
    make: () =>
      laid(0.235, [
        {
          x: bloop(pitch("E5"), pitch("A4"), pitch("D5"), 0.11),
          gain: 0.9,
        },
        { x: bloop(pitch("A5"), pitch("D5"), pitch("G5"), 0.11), at: 0.12 },
      ]),
  },
  // Static rising to Soft, landing on C5.
  {
    name: "charge-1",
    seconds: 0.27,
    rms: -22,
    make: () => chargeUp(pitch("G4"), pitch("C5"), 0.26, 5, 98),
  },
  // Static rising to Fluffy, landing on E5.
  {
    name: "charge-2",
    seconds: 0.3,
    rms: -22.3,
    make: () => chargeUp(pitch("C5"), pitch("E5"), 0.29, 7, 121),
  },
  // Static rising to Frizzy, landing on G5 with a fizz.
  {
    name: "charge-3",
    seconds: 0.34,
    rms: -22.3,
    make: () =>
      laid(0.33, [
        chargeUp(pitch("E5"), pitch("G5"), 0.33, 9, 55),
        {
          x: swelled(crackle(0.16, 45, 1, 56), 0.03, 0.1),
          at: 0.16,
          gain: 0.45,
        },
      ]),
  },
  // A smoothing "shh" over a note falling from E5 to C5.
  {
    name: "calm",
    seconds: 0.26,
    rms: -24,
    make: () => {
      const fall = glide(pitch("E5"), pitch("C5"), 0.16, 0.22);
      return laid(0.25, [
        swish(2600, 1100, 0.24, 0.9, 0.25, 286),
        {
          x: swelled(osc("sine", fall, 0.22), 0.03, 0.14),
          at: 0.01,
          gain: 0.4,
        },
      ]);
    },
  },
  // A hum rising from 180 Hz to C5 as the crackle grows denser, with no
  // ending of its own: made to be played once from its start while a
  // finger stays (`playWhileHeld()`), and faded out when it lifts, never
  // looped.
  {
    name: "charging",
    seconds: 1.4,
    rms: -24.5,
    make: () => {
      const seconds = 1.4;
      const buzz = softSquare(
        glide(180, pitch("C5"), seconds, seconds),
        seconds,
      );
      const hum = filter(buzz, "lp", glide(700, 2000, seconds, seconds), 0.8);
      const sparks = crackle(seconds, 90, 2.4, 173);
      const rising = mix([
        { x: gain(hum, ramp(seconds, 0.35, 1)), gain: 0.5 },
        gain(sparks, ramp(seconds, 0.4, 1)),
      ]);
      return swelled(rising, 0.03, 0);
    },
  },
  // One tiny static tick, and a fainter one after it.
  {
    name: "spark",
    seconds: 0.04,
    rms: -32,
    make: () =>
      laid(0.03, [
        { x: click(2800, 0.009, 47), at: 0.003 },
        { x: click(2400, 0.007, 48), at: 0.013, gain: 0.4 },
      ]),
  },
];
