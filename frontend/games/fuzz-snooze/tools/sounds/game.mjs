// The sounds of a game's course: a flock coming in, cleared, and near to
// landing, the game's end and a new best, and what the cards and the buttons
// play.

import { pitch } from "@fz/dev/synth";
import { runOf } from "./voices.mjs";

/** @import { Recipe } from "./voices.mjs" */

/**
 * The recipes of a game's course, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  {
    name: "wave",
    tones: runOf(["G5", "E5"], 0.2, {
      seconds: 0.28,
      gain: 0.5,
      attack: 0.03,
      curve: 1.6,
      wobble: { rate: 4, by: 0.008 },
    }),
    soften: 3000,
    gain: 0.5,
  },
  {
    name: "cleared",
    tones: [
      ...runOf(["C5", "E5", "G5"], 0.085, {
        seconds: 0.14,
        wave: "tri",
        gain: 0.5,
        curve: 2,
      }),
      {
        at: 0.255,
        seconds: 0.23,
        from: pitch("C6"),
        wave: "tri",
        gain: 0.5,
        curve: 2,
      },
      { at: 0.255, seconds: 0.23, from: pitch("C5"), gain: 0.2, curve: 2 },
    ],
    gain: 0.62,
  },
  {
    // Two low pulses, each A4 with a little of its octave.
    name: "low",
    tones: [
      ...runOf(["A4", "A4"], 0.2, {
        seconds: 0.15,
        gain: 0.5,
        attack: 0.02,
        curve: 1.4,
      }),
      ...runOf(["A5", "A5"], 0.2, {
        seconds: 0.15,
        wave: "tri",
        gain: 0.18,
        attack: 0.02,
        curve: 1.6,
      }),
    ],
    gain: 0.5,
  },
  {
    // A lullaby of 4 falling notes, the last held over its octave below.
    name: "over",
    tones: [
      ...runOf(["G5", "E5", "D5"], 0.3, {
        seconds: 0.36,
        gain: 0.5,
        attack: 0.03,
        curve: 1.5,
      }),
      {
        at: 0.9,
        seconds: 0.8,
        from: pitch("C5"),
        gain: 0.5,
        attack: 0.03,
        curve: 1.4,
        wobble: { rate: 3.5, by: 0.012 },
      },
      {
        at: 0.9,
        seconds: 0.8,
        from: pitch("C4"),
        gain: 0.22,
        attack: 0.03,
        curve: 1.4,
      },
    ],
    soften: 2600,
    gain: 0.5,
  },
  {
    name: "best",
    tones: [
      ...runOf(["C5", "E5", "G5", "C6"], 0.08, {
        seconds: 0.13,
        wave: "tri",
        gain: 0.5,
        curve: 2,
      }),
      {
        at: 0.32,
        seconds: 0.5,
        from: pitch("E6"),
        wave: "tri",
        gain: 0.5,
        curve: 1.8,
        flutter: 14,
      },
      { at: 0.32, seconds: 0.5, from: pitch("E5"), gain: 0.2, curve: 1.8 },
    ],
    hisses: [
      {
        at: 0.32,
        seconds: 0.3,
        from: 3400,
        narrow: 3,
        gain: 0.18,
        curve: 2,
        flutter: 14,
        seed: 24432,
      },
    ],
    gain: 0.66,
  },
  {
    name: "start",
    tones: runOf(["G5", "C6"], 0.07, { seconds: 0.12, gain: 0.5, curve: 2 }),
    gain: 0.42,
  },
  {
    name: "pause",
    tones: runOf(["E5", "C5"], 0.06, {
      seconds: 0.08,
      wave: "tri",
      gain: 0.5,
      curve: 2,
    }),
    gain: 0.34,
  },
  {
    name: "resume",
    tones: runOf(["C5", "E5"], 0.06, {
      seconds: 0.08,
      wave: "tri",
      gain: 0.5,
      curve: 2,
    }),
    gain: 0.34,
  },
  {
    name: "button",
    tones: [
      {
        seconds: 0.035,
        from: 1050,
        to: 900,
        wave: "tri",
        gain: 0.5,
        curve: 2.5,
      },
    ],
    gain: 0.3,
  },
];
