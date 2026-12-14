// The sounds of the game's start and end and of its cards, the design's
// recipes on the house's synth: the end of a game, a new best, a game
// starting, pausing and resuming, the 3-2-1 before play goes on, and a
// button on a card.

import { fm, gain, mix } from "@fz/dev/synth";
import {
  air,
  bell,
  envelope,
  glideThrough,
  keyNote,
  mixAtLeast,
  ramp,
  room,
  tone,
  tremolo,
} from "./voices.mjs";

/** @import { Layer, Signal } from "@fz/dev/synth" */
/** @import { Recipe } from "../build-sounds.mjs" */

/**
 * Returns the end of a game: three soft falling notes, A4, G4 and E4, that
 * settle over a quiet C4.
 *
 * @returns {Signal}
 */
function over() {
  const strike = { bright: 0.7, attack: 0.012, strike: 0 };
  const out = mix([
    bell(keyNote("A4"), 0.5, strike),
    { x: bell(keyNote("G4"), 0.5, strike), at: 0.26, gain: 0.9 },
    { x: bell(keyNote("E4"), 0.58, strike), at: 0.52, gain: 0.85 },
    { x: bell(keyNote("C4"), 0.56, strike), at: 0.54, gain: 0.4 },
  ]);
  return room(out, { mix: 0.2, decay: 0.6, tail: 0.05 });
}

/**
 * Returns a new best score: a rising run of the key from C5 to C6, with a
 * little sparkle over its top.
 *
 * @returns {Signal}
 */
function best() {
  const run = ["C5", "D5", "E5", "G5", "A5", "C6"];
  /** @type {Layer[]} */
  const layers = run.map((name, k) => ({
    x: bell(keyNote(name), k === run.length - 1 ? 0.75 : 0.32, { bright: 1 }),
    at: k * 0.07,
    gain: 0.8 + 0.04 * k,
  }));
  ["E6", "G6", "C7", "E7"].forEach((name, k) => {
    layers.push({
      x: tremolo(
        tone(0.3, keyNote(name), 0.1, { attack: 0.006, decay: 0.3 }),
        11,
        0.4,
        k / 4,
      ),
      at: 0.42 + k * 0.045,
      gain: 0.22,
    });
  });
  return room(mixAtLeast(1.15, layers), { mix: 0.2, decay: 0.5, tail: 0.06 });
}

/**
 * Returns the soft two-note "ready" of a game starting: C5, then G5.
 *
 * @returns {Signal}
 */
function start() {
  const strike = { bright: 0.8, attack: 0.006, strike: 0.03 };
  const out = mix([
    bell(keyNote("C5"), 0.22, strike),
    { x: bell(keyNote("G5"), 0.23, strike), at: 0.12 },
  ]);
  return room(out, { mix: 0.15, decay: 0.3, tail: 0.02 });
}

/**
 * Returns two small notes of the key a step apart, one after the other.
 *
 * @param {string} first
 * @param {string} second
 * @returns {Signal}
 */
function steps(first, second) {
  const shape = { attack: 0.005, decay: 0.06, release: 0.01 };
  return mix([
    tone(0.06, keyNote(first), 0.3, shape),
    { x: tone(0.07, keyNote(second), 0.3, shape), at: 0.05 },
  ]);
}

/**
 * Returns the soft woodblock tick of the 3-2-1: a C6 that loses its edge at
 * once, a hollow G6 and a click.
 *
 * @returns {Signal}
 */
function count() {
  const seconds = 0.08;
  const shape = { attack: 0.003, decay: 0.06, release: 0.01 };
  const body = gain(
    fm(keyNote("C6"), 1, ramp(seconds, 1.2, 0, 0.01), seconds),
    envelope(seconds, shape),
  );
  const hollow = tone(seconds, keyNote("G6"), 0, { ...shape, decay: 0.035 });
  const click = gain(
    air(0.005, 2500, 1, 12),
    envelope(0.005, { attack: 0.002, release: 0.002 }),
  );
  return mix([
    body,
    { x: hollow, gain: 0.35 },
    { x: click, at: 0.001, gain: 0.3 },
  ]);
}

/**
 * Returns the soft tap of a button on a card: A5 falling to E5, with a
 * touch of air.
 *
 * @returns {Signal}
 */
function button() {
  const seconds = 0.05;
  const path = glideThrough(
    seconds,
    [
      [0, keyNote("A5")],
      [0.03, keyNote("E5")],
    ],
    "out",
  );
  const tap = tone(seconds, path, 0.3, {
    attack: 0.004,
    decay: 0.04,
    release: 0.008,
  });
  const touch = gain(
    air(seconds, 1500, 0.9, 13),
    envelope(seconds, { attack: 0.003, decay: 0.012, release: 0.008 }),
  );
  return mix([tap, { x: touch, gain: 0.6 }]);
}

/**
 * The recipes of the game's start and end and its cards, in the sprite's
 * order, each at the design's peak, those in a room fading out longer for
 * its tail.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  { name: "over", peak: -8, fadeOut: 0.05, make: over },
  { name: "best", peak: -5, fadeOut: 0.05, make: best },
  { name: "start", peak: -8, fadeOut: 0.02, make: start },
  { name: "pause", peak: -13, make: () => steps("G5", "E5") },
  { name: "resume", peak: -13, make: () => steps("E5", "G5") },
  { name: "count", peak: -17, make: count },
  { name: "button", peak: -18, make: button },
];
