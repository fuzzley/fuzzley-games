// The room things' answers to a tap, one for each kind: cloth, glass and
// china, a chandelier, a starry thing, a clock, creaky wood, a padded
// thing, a plant, a lamp, a bathtub, a stove and a loom. Each is quiet, so
// a room tapped all over stays soft: none is louder than `place` by its
// loudest 200 ms.

import {
  fade,
  filter,
  gain,
  glide,
  mix,
  osc,
  pitch,
  unit,
} from "@fz/dev/synth";
import {
  bell,
  bloop,
  click,
  crackle,
  enveloped,
  highBell,
  laid,
  softBell,
  softSquare,
  sprung,
  swelled,
  swish,
  thud,
  thump,
  tremolo,
  weaving,
  wood,
} from "./voices.mjs";

/** @import { Recipe } from "../build-sounds.mjs" */
/** @import { Partial } from "./voices.mjs" */
/** @import { Signal } from "@fz/dev/synth" */

/**
 * Glass's partials: a clear note and two faint, uneven ones over it.
 *
 * @type {readonly Partial[]}
 */
const GLASS = [
  { ratio: 1, gain: 1, decay: 0.35 },
  { ratio: 2.76, gain: 0.18, decay: 0.16 },
  { ratio: 5.4, gain: 0.05, decay: 0.08 },
];

/**
 * Returns one tap on glass: a short clear note that dies away to nothing.
 *
 * @param {number} freq In Hz.
 * @param {number} seconds
 * @returns {Signal}
 */
function glass(freq, seconds) {
  return fade(bell(freq, seconds, GLASS, 0.002), 0, seconds / 2);
}

/**
 * Returns a wooden creak at full scale: a low rasping note that bends from
 * one pitch to another, in Hz, as the wood gives.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} seconds
 * @returns {Signal}
 */
function creak(from, to, seconds) {
  const strain = glide(from, to, seconds * 0.8, seconds);
  const rub = filter(softSquare(strain, seconds), "bp", 900, 2);
  const giving = swelled(rub, seconds / 5, seconds / 2);
  return unit(tremolo(giving, 0.9, 38));
}

/**
 * The answers' recipes, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  // A swish there and a swish back.
  {
    name: "answer-swish",
    seconds: 0.28,
    rms: -29.3,
    make: () =>
      laid(0.27, [
        { x: swish(600, 1500, 0.14, 1, 0.5, 1010), gain: 0.8 },
        { x: swish(1400, 700, 0.14, 1, 0.35, 1011), at: 0.12, gain: 0.7 },
      ]),
  },
  // One soft tap on G5.
  {
    name: "answer-tink",
    seconds: 0.22,
    rms: -27.6,
    make: () =>
      laid(0.21, [
        { x: click(2200, 0.01, 112), gain: 0.3 },
        { x: glass(pitch("G5"), 0.2), at: 0.004, gain: 0.9 },
      ]),
  },
  // Five tiny glassy ticks falling from C6 to D5.
  {
    name: "answer-tinkle",
    seconds: 0.33,
    rms: -29.1,
    make: () =>
      laid(
        0.32,
        [
          { note: "C6", at: 0 },
          { note: "A5", at: 0.045 },
          { note: "G5", at: 0.1 },
          { note: "E5", at: 0.145 },
          { note: "D5", at: 0.21 },
        ].map(({ note, at }, i) => ({
          x: glass(pitch(note), 0.11),
          at,
          gain: 0.9 - 0.08 * i,
        })),
      ),
  },
  // D6, G6 and A6, very soft, like stars coming out, in more of the room
  // than most.
  {
    name: "answer-twinkle",
    seconds: 0.42,
    rms: -31,
    room: 1.4,
    make: () =>
      laid(
        0.41,
        [
          { note: "D6", at: 0 },
          { note: "G6", at: 0.1 },
          { note: "A6", at: 0.19 },
        ].map(({ note, at }) => ({
          x: swelled(highBell(pitch(note), 0.22), 0.006, 0.12),
          at,
          gain: 0.8,
        })),
      ),
  },
  // A tick, a tock, then one small chime on G5.
  {
    name: "answer-tick",
    seconds: 0.43,
    rms: -29.2,
    room: 1.2,
    make: () =>
      fade(
        laid(0.42, [
          { x: wood(pitch("E5"), 0.05, 113), gain: 0.6 },
          { x: wood(pitch("C5"), 0.06, 114), at: 0.11, gain: 0.7 },
          { x: softBell(pitch("G5"), 0.2), at: 0.22, gain: 0.6 },
        ]),
        0,
        0.12,
      ),
  },
  // One low creak there, from C4 to E4, and one back.
  {
    name: "answer-creak",
    seconds: 0.35,
    rms: -26.7,
    make: () =>
      laid(0.34, [
        creak(pitch("C4"), pitch("E4"), 0.14),
        { x: creak(pitch("E4"), pitch("C4"), 0.14), at: 0.19, gain: 0.85 },
      ]),
  },
  // A soft thud and a slow bounce that settles on E4.
  {
    name: "answer-boing",
    seconds: 0.31,
    rms: -23.5,
    make: () => {
      const bounce = sprung(
        glide(pitch("C4"), pitch("E4"), 0.04, 0.27),
        0.14,
        13,
        0.09,
      );
      const spring = enveloped(
        mix([
          osc("sine", bounce, 0.27),
          { x: osc("tri", bounce, 0.27), gain: 0.5 },
        ]),
        { attack: 0.012, decay: 0.1, sustain: 0.45, release: 0.13 },
      );
      return laid(0.3, [
        { x: thud(pitch("E4"), pitch("C4"), 0.06, 0.4, 115), gain: 0.7 },
        { x: spring, at: 0.015, gain: 0.55 },
      ]);
    },
  },
  // Leaves brushed.
  {
    name: "answer-rustle",
    seconds: 0.3,
    rms: -30.4,
    make: () =>
      laid(0.29, [
        {
          x: swelled(crackle(0.28, 30, 1, 616), 0.05, 0.12),
          gain: 0.6,
        },
        {
          x: tremolo(swish(1100, 1700, 0.28, 0.9, 0.4, 617), 0.8, 19),
          gain: 0.6,
        },
      ]),
  },
  // A lamp's switch, then a warm tone that blooms on C5 as if light came
  // on.
  {
    name: "answer-click",
    seconds: 0.36,
    rms: -27.4,
    make: () => {
      const rise = glide(pitch("A4"), pitch("C5"), 0.08, 0.3);
      const glow = mix([
        osc("sine", rise, 0.3),
        { x: osc("tri", rise, 0.3), gain: 0.3 },
      ]);
      return laid(0.35, [
        { x: click(1600, 0.014, 118), gain: 0.5 },
        { x: thump(pitch("G4"), pitch("E4"), 0.03), at: 0.002, gain: 0.3 },
        { x: swelled(glow, 0.07, 0.17), at: 0.04, gain: 0.6 },
      ]);
    },
  },
  // A small splash and 2 bubbles.
  {
    name: "answer-splash",
    seconds: 0.35,
    rms: -27.5,
    make: () =>
      laid(0.34, [
        { x: swish(2000, 800, 0.13, 0.8, 0.12, 919), gain: 0.9 },
        {
          x: bloop(pitch("E5"), pitch("A4"), pitch("E5"), 0.08),
          at: 0.15,
          gain: 0.5,
        },
        {
          x: bloop(pitch("G5"), pitch("C5"), pitch("G5"), 0.08),
          at: 0.25,
          gain: 0.45,
        },
      ]),
  },
  // A kettle's short breathy whistle, rising from E5 to A5.
  {
    name: "answer-whistle",
    seconds: 0.32,
    rms: -29.4,
    make: () => {
      const seconds = 0.3;
      const rise = glide(pitch("E5"), pitch("A5"), 0.09, seconds);
      const tone = swelled(osc("sine", rise, seconds), 0.06, 0.12);
      return mix([
        gain(tremolo(tone, 0.25, 27), 0.7),
        { x: swish(1300, 2200, seconds, 1.5, 0.3, 220), gain: 0.35 },
      ]);
    },
  },
  // One pass of the loom, without its bells.
  { name: "answer-clack", seconds: 0.32, rms: -25.4, make: weaving },
];
