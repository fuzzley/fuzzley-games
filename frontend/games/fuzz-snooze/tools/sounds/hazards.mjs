// The sounds of what comes down from the flock and lies in your way: a yawn,
// one popped, one that makes you drowsy and you wide awake again, a sleeper
// that rocks, rolls out and lands on the rug, and your push at it there.

import { pitch } from "@fz/dev/synth";
import { runOf } from "./voices.mjs";

/** @import { Recipe } from "./voices.mjs" */

/**
 * When a rocking sleeper knocks, in seconds.
 *
 * @type {readonly number[]}
 */
const KNOCKS = [0, 0.2, 0.4];

/**
 * The recipes of the hazards, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  {
    name: "yawn",
    tones: [
      {
        seconds: 0.46,
        from: 640,
        to: 370,
        gain: 0.5,
        attack: 0.09,
        curve: 1.3,
        wobble: { rate: 5, by: 0.015 },
      },
    ],
    hisses: [
      {
        at: 0.02,
        seconds: 0.4,
        from: 1100,
        to: 600,
        narrow: 1.4,
        gain: 0.098,
        attack: 0.1,
        curve: 1.2,
        seed: 10754,
      },
    ],
    gain: 0.42,
  },
  {
    name: "pop",
    tones: [{ seconds: 0.045, from: 700, to: 1150, gain: 0.4, curve: 2 }],
    hisses: [
      {
        seconds: 0.05,
        from: 1800,
        to: 2700,
        narrow: 3,
        gain: 1.2,
        curve: 2.5,
        seed: 11731,
      },
    ],
    gain: 0.5,
  },
  {
    name: "drowsy",
    tones: [
      {
        seconds: 0.14,
        from: pitch("E5"),
        wave: "tri",
        gain: 0.5,
        attack: 0.01,
        curve: 1.5,
      },
      {
        at: 0.11,
        seconds: 0.15,
        from: pitch("C5"),
        wave: "tri",
        gain: 0.5,
        attack: 0.01,
        curve: 1.5,
      },
      {
        at: 0.22,
        seconds: 0.27,
        from: pitch("A4"),
        to: pitch("G#4"),
        wave: "tri",
        gain: 0.5,
        attack: 0.01,
        curve: 1.3,
        wobble: { rate: 4, by: 0.02 },
      },
    ],
    soften: 2400,
    gain: 0.56,
  },
  {
    name: "wide",
    tones: runOf(["C5", "G5"], 0.065, { seconds: 0.1, gain: 0.5, curve: 2 }),
    gain: 0.5,
  },
  {
    name: "rock",
    tones: KNOCKS.map((at) => ({
      at,
      seconds: 0.06,
      from: 520,
      to: 330,
      wave: "tri",
      gain: 0.55,
      curve: 2.5,
    })),
    hisses: KNOCKS.map((at, knock) => ({
      at,
      seconds: 0.03,
      from: 900,
      narrow: 2,
      gain: 0.5,
      curve: 3,
      seed: 14662 + 131 * knock,
    })),
    gain: 0.55,
  },
  {
    name: "roll",
    tones: [
      {
        seconds: 0.36,
        from: 900,
        to: 430,
        wave: "tri",
        gain: 0.5,
        attack: 0.02,
        curve: 1.2,
        wobble: { rate: 9, by: 0.03 },
      },
    ],
    gain: 0.36,
  },
  {
    name: "land",
    tones: [
      { seconds: 0.17, from: 300, to: 170, gain: 0.3, curve: 2 },
      {
        seconds: 0.11,
        from: 700,
        to: 400,
        wave: "tri",
        gain: 0.7,
        curve: 2,
      },
    ],
    hisses: [
      {
        seconds: 0.09,
        from: 1100,
        to: 600,
        narrow: 1.2,
        gain: 0.6,
        curve: 2.5,
        seed: 16616,
      },
    ],
    gain: 0.5,
  },
  {
    name: "push",
    tones: [
      {
        at: 0.02,
        seconds: 0.2,
        from: 300,
        to: 420,
        wave: "tri",
        gain: 0.2,
        attack: 0.1,
        curve: 1.5,
      },
    ],
    hisses: [
      {
        seconds: 0.24,
        from: 600,
        to: 1700,
        narrow: 2.2,
        gain: 1.1,
        attack: 0.12,
        curve: 1.5,
        seed: 17593,
      },
    ],
    gain: 0.5,
  },
];
