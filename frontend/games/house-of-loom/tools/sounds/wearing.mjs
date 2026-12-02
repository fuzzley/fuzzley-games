// Wearing's sounds: a thing going on and coming off each slot, each slot on
// its note of C major pentatonic (hat C5, neck D5, glasses E5, seat G4, face
// A5), the note rising to it as a thing goes on and falling from it as it
// comes off, a clinger in the fur and out, and the scene changing.

import { SR, glide, mix, osc, pitch } from "@fz/dev/synth";
import {
  click,
  enveloped,
  laid,
  plucked,
  swelled,
  swish,
  thud,
} from "./voices.mjs";

/** @import { Recipe } from "../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/**
 * Returns a high pip that bends from one pitch to another, in Hz, over a
 * hum an octave below as strong as it, as a high bell has.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} bend How long the bend takes, in seconds.
 * @param {number} seconds
 * @returns {Signal}
 */
function highPip(from, to, bend, seconds) {
  const top = osc("sine", glide(from, to, bend, seconds), seconds);
  const hum = osc("sine", glide(from / 2, to / 2, bend, seconds), seconds);
  return mix([plucked(top, 0.004), { x: plucked(hum, 0.012), gain: 0.95 }]);
}

/**
 * Returns a pitch, in Hz a sample, that springs about another as it comes
 * to rest.
 *
 * @param {Signal} center
 * @param {number} depth The first swing, as a share of the center.
 * @param {number} speed Swings a second.
 * @param {number} settle Seconds for the swing to fall to about a third.
 * @returns {Signal}
 */
function sprung(center, depth, speed, settle) {
  return center.map((freq, i) => {
    const t = i / SR;
    const swing = depth * Math.exp(-t / settle);
    return freq * (1 + swing * Math.sin(2 * Math.PI * speed * t));
  });
}

/**
 * Wearing's recipes, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  // A felt thud with a round C5 on top, rising to it from A4.
  {
    name: "hat-on",
    seconds: 0.165,
    rms: -21,
    make: () => {
      const rise = glide(pitch("A4"), pitch("C5"), 0.03, 0.14);
      const note = enveloped(osc("sine", rise, 0.14), {
        attack: 0.008,
        decay: 0.04,
        sustain: 0.55,
        release: 0.08,
      });
      return laid(0.15, [
        { x: thud(pitch("G4"), pitch("C4"), 0.08, 0.3, 20), gain: 0.8 },
        { x: note, at: 0.006, gain: 0.7 },
      ]);
    },
  },
  // A short upward "fwip", and a blip falling from C5.
  {
    name: "hat-off",
    seconds: 0.11,
    rms: -23,
    make: () => {
      const fall = glide(pitch("C5"), pitch("G4"), 0.05, 0.075);
      return laid(0.1, [
        { x: swish(800, 2600, 0.06, 1.2, 0.5, 21), gain: 0.8 },
        { x: plucked(osc("sine", fall, 0.075), 0.006), at: 0.02, gain: 0.8 },
      ]);
    },
  },
  // Two tiny clicks of the arms, then a short E5.
  {
    name: "glasses-on",
    seconds: 0.19,
    rms: -23.5,
    make: () => {
      const rise = glide(pitch("D5"), pitch("E5"), 0.02, 0.11);
      return laid(0.18, [
        { x: click(2400, 0.012, 22), gain: 0.5 },
        { x: click(2700, 0.012, 23), at: 0.035, gain: 0.55 },
        { x: plucked(osc("tri", rise, 0.11), 0.005), at: 0.068, gain: 0.8 },
      ]);
    },
  },
  // One click, and a blip falling from E5.
  {
    name: "glasses-off",
    seconds: 0.12,
    rms: -23,
    make: () => {
      const fall = glide(pitch("E5"), pitch("C5"), 0.05, 0.08);
      return laid(0.11, [
        { x: click(2400, 0.012, 24), gain: 0.5 },
        { x: plucked(osc("tri", fall, 0.08), 0.005), at: 0.02, gain: 0.8 },
      ]);
    },
  },
  // A rising swish of cloth, with a note rising to D5.
  {
    name: "neck-on",
    seconds: 0.185,
    rms: -23,
    make: () => {
      const rise = glide(pitch("C5"), pitch("D5"), 0.08, 0.15);
      return laid(0.175, [
        { x: swish(600, 2000, 0.16, 1.1, 0.45, 25), gain: 0.9 },
        {
          x: swelled(osc("sine", rise, 0.15), 0.03, 0.08),
          at: 0.02,
          gain: 0.4,
        },
      ]);
    },
  },
  // A shorter swish the other way, with a note falling from D5.
  {
    name: "neck-off",
    seconds: 0.12,
    rms: -23,
    make: () => {
      const fall = glide(pitch("D5"), pitch("A4"), 0.07, 0.09);
      return laid(0.11, [
        { x: swish(2000, 600, 0.1, 1.1, 0.3, 26), gain: 0.9 },
        {
          x: swelled(osc("sine", fall, 0.09), 0.015, 0.05),
          at: 0.01,
          gain: 0.4,
        },
      ]);
    },
  },
  // A soft "boop" up to A5.
  {
    name: "face-on",
    seconds: 0.075,
    rms: -21,
    make: () =>
      enveloped(
        osc("sine", glide(pitch("E5"), pitch("A5"), 0.02, 0.065), 0.065),
        {
          attack: 0.006,
          decay: 0.025,
          sustain: 0.6,
          release: 0.03,
        },
      ),
  },
  // A shorter "boop" down from A5.
  {
    name: "face-off",
    seconds: 0.055,
    rms: -21.5,
    make: () =>
      enveloped(
        osc("sine", glide(pitch("A5"), pitch("E5"), 0.035, 0.045), 0.045),
        {
          attack: 0.005,
          decay: 0.02,
          sustain: 0.5,
          release: 0.02,
        },
      ),
  },
  // A static tick, then a pip up to C6.
  {
    name: "cling",
    seconds: 0.11,
    rms: -22,
    make: () =>
      laid(0.1, [
        { x: click(2800, 0.012, 27), gain: 0.7 },
        {
          x: highPip(pitch("A5"), pitch("C6"), 0.012, 0.08),
          at: 0.016,
          gain: 0.8,
        },
      ]),
  },
  // A static tick, then a pip falling from C6.
  {
    name: "cling-off",
    seconds: 0.09,
    rms: -23,
    make: () =>
      laid(0.08, [
        { x: click(2800, 0.012, 28), gain: 0.7 },
        {
          x: highPip(pitch("C6"), pitch("G5"), 0.04, 0.062),
          at: 0.014,
          gain: 0.8,
        },
      ]),
  },
  // A thud, and a springy wobble that settles on G4.
  {
    name: "seat-on",
    seconds: 0.225,
    rms: -21,
    make: () => {
      const bounce = sprung(
        glide(pitch("E4"), pitch("G4"), 0.03, 0.19),
        0.09,
        24,
        0.07,
      );
      const spring = enveloped(
        mix([
          osc("sine", bounce, 0.19),
          { x: osc("tri", bounce, 0.19), gain: 0.5 },
        ]),
        { attack: 0.01, decay: 0.08, sustain: 0.45, release: 0.09 },
      );
      return laid(0.215, [
        { x: thud(pitch("E4"), pitch("C4"), 0.07, 0.3, 31), gain: 0.8 },
        { x: spring, at: 0.02, gain: 0.5 },
      ]);
    },
  },
  // A small "bip" falling from G4, with its octave.
  {
    name: "seat-off",
    seconds: 0.08,
    rms: -20,
    make: () => {
      const fall = glide(pitch("G4"), pitch("E4"), 0.045, 0.068);
      const above = glide(pitch("G5"), pitch("E5"), 0.045, 0.068);
      return enveloped(
        mix([
          osc("sine", fall, 0.068),
          { x: osc("tri", fall, 0.068), gain: 0.5 },
          { x: osc("sine", above, 0.068), gain: 0.3 },
        ]),
        { attack: 0.005, decay: 0.02, sustain: 0.6, release: 0.03 },
      );
    },
  },
  // A wide whoosh over a low C4.
  {
    name: "backdrop",
    seconds: 0.31,
    rms: -23,
    make: () =>
      laid(0.3, [
        { x: swish(500, 1700, 0.29, 0.6, 0.45, 33), gain: 0.8 },
        {
          x: swelled(osc("tri", pitch("C4"), 0.28), 0.09, 0.15),
          at: 0.01,
          gain: 0.45,
        },
      ]),
  },
];
