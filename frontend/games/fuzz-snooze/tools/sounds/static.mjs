// The sounds of your static: full, and let go in a jolt.

import { pitch } from "@fz/dev/synth";

/** @import { Recipe } from "./voices.mjs" */

/**
 * The recipes of your static, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  {
    name: "ready",
    tones: [
      { seconds: 0.13, from: pitch("E6"), gain: 0.45, curve: 2 },
      {
        at: 0.09,
        seconds: 0.3,
        from: pitch("B6"),
        gain: 0.45,
        curve: 2,
        flutter: 28,
      },
    ],
    hisses: [
      {
        at: 0.09,
        seconds: 0.22,
        from: 3600,
        narrow: 3,
        gain: 0.21,
        curve: 2,
        flutter: 28,
        seed: 18570,
      },
    ],
    gain: 0.55,
  },
  {
    name: "jolt",
    tones: [
      {
        seconds: 0.3,
        from: 330,
        to: 1500,
        wave: "saw",
        gain: 0.35,
        curve: 0.7,
      },
      {
        seconds: 0.12,
        from: 440,
        to: 330,
        wave: "pulse",
        gain: 0.18,
        curve: 2,
      },
    ],
    hisses: [
      {
        seconds: 0.34,
        from: 1300,
        to: 3400,
        narrow: 1.4,
        gain: 0.7,
        curve: 0.9,
        flutter: 52,
        seed: 19547,
      },
    ],
    gain: 0.95,
  },
];
