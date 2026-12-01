/**
 * A draft music-box loop for Liana's House of Loom: a sparse tune in C major
 * pentatonic over a soft low note, which nobody has heard yet.
 */

import { RATE, bell, biquad, level, noteHz, room } from "./synth.mjs";

/** @import { Partial } from "./synth.mjs" */

const BPM = 92;
const BEATS = 30;
const RMS_DB = -26;
const PEAK_DB = -10;
const TOP_HZ = 3600;

/** @type {Partial[]} */
const TINE = [
  { ratio: 1, gain: 1, decay: 1.7 },
  { ratio: 2, gain: 0.2, decay: 0.9 },
  { ratio: 3, gain: 0.05, decay: 0.5 },
];

/** @type {Partial[]} */
const LOW = [
  { ratio: 1, gain: 1, decay: 2.4 },
  { ratio: 2, gain: 0.5, decay: 1.9 },
  { ratio: 3, gain: 0.2, decay: 1.3 },
];

/**
 * The tune, as a beat, a note and a gain each: ten bars of three beats.
 *
 * @type {Array<[number, string, number]>}
 */
const TUNE = [
  [0, "E5", 1],
  [1, "G5", 0.8],
  [2, "A5", 0.9],
  [3, "G5", 1],
  [5, "E5", 0.7],
  [6, "D5", 0.9],
  [7, "E5", 0.8],
  [8, "G5", 0.9],
  [9, "E5", 1],
  [12, "A5", 1],
  [13, "C6", 0.85],
  [14, "A5", 0.8],
  [15, "G5", 1],
  [17, "E5", 0.7],
  [18, "D5", 0.9],
  [19, "E5", 0.75],
  [20, "D5", 0.8],
  [21, "C5", 1],
  [24, "E5", 0.9],
  [25.5, "G5", 0.7],
  [27, "D5", 0.9],
  [28.5, "C5", 0.6],
];

/**
 * The low notes, one at the start of each bar.
 *
 * @type {Array<[number, string, number]>}
 */
const UNDER = [
  [0, "C3", 0.5],
  [3, "C3", 0.4],
  [6, "G3", 0.4],
  [9, "C3", 0.45],
  [12, "A3", 0.4],
  [15, "C3", 0.45],
  [18, "G3", 0.4],
  [21, "C3", 0.5],
  [24, "C3", 0.4],
  [27, "G3", 0.4],
];

/**
 * Adds a note into a loop, carrying what rings past the end around to the
 * start.
 *
 * @param {Float32Array} loop Changed in place.
 * @param {Float32Array} note
 * @param {number} start The note's first sample in the loop.
 * @param {number} amount
 * @returns {void}
 */
function wrapInto(loop, note, start, amount) {
  for (let i = 0; i < note.length; i++) {
    loop[(start + i) % loop.length] += amount * note[i];
  }
}

/**
 * Renders the loop, which runs for 30 beats at 92 a minute and joins its own
 * start without a seam, the room's tail included.
 *
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function renderLoop(rate = RATE) {
  const beat = (60 / BPM) * rate;
  const loop = new Float32Array(Math.round(BEATS * beat));
  for (const [at, note, amount] of TUNE) {
    const tine = bell(noteHz(note), 1.8, TINE, 0.005, rate);
    wrapInto(loop, tine, Math.round(at * beat), amount);
  }
  for (const [at, note, amount] of UNDER) {
    const low = bell(noteHz(note), 2.4, LOW, 0.03, rate);
    wrapInto(loop, low, Math.round(at * beat), amount);
  }
  const twice = new Float32Array(2 * loop.length);
  twice.set(loop);
  twice.set(loop, loop.length);
  const roomy = room(twice, 0.3, 0.7, 2400, rate);
  const dull = biquad(
    biquad(roomy, "low", TOP_HZ, 0.54, rate),
    "low",
    TOP_HZ,
    1.31,
    rate,
  );
  return level(dull.slice(loop.length, 2 * loop.length), RMS_DB, PEAK_DB);
}
