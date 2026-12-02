// The picture's and the looks' sounds: a picture taken and sliding out, a
// look kept in the album and removed, and Surprise me.

import { fade, filter, glide, pitch, unit } from "@fz/dev/synth";
import {
  click,
  highBell,
  laid,
  pip,
  puff,
  softSquare,
  swelled,
  swish,
  thud,
  thump,
  tremolo,
} from "./voices.mjs";

/** @import { Recipe } from "../build-sounds.mjs" */

/**
 * The picture's and the looks' recipes, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  // A camera's two-part click, each part two bursts of noise over a small
  // thump, in less of the room than most.
  {
    name: "shutter",
    seconds: 0.12,
    rms: -22,
    room: 0.8,
    make: () =>
      laid(0.11, [
        { x: click(2000, 0.03, 58), gain: 0.8 },
        { x: click(900, 0.035, 59), at: 0.002, gain: 0.7 },
        { x: thump(pitch("E5"), pitch("A4"), 0.03), at: 0.002, gain: 0.5 },
        { x: click(1500, 0.04, 60), at: 0.05 },
        { x: click(650, 0.045, 61), at: 0.052, gain: 0.8 },
        { x: thump(pitch("C5"), pitch("E4"), 0.04), at: 0.052, gain: 0.5 },
      ]),
  },
  // A soft whirr: a small motor turning from G3 to A3, under a breath.
  {
    name: "print",
    seconds: 0.22,
    rms: -23,
    make: () => {
      const seconds = 0.21;
      const buzz = softSquare(
        glide(pitch("G3"), pitch("A3"), seconds, seconds),
        seconds,
      );
      const motor = unit(filter(filter(buzz, "bp", 880, 1.2), "hp", 420, 0.7));
      return swelled(
        laid(seconds, [
          tremolo(motor, 0.6, 31),
          { x: swish(1000, 1400, seconds, 0.8, 0.3, 75), gain: 0.35 },
        ]),
        0.03,
        0.06,
      );
    },
  },
  // A soft stamp with a short C6.
  {
    name: "save",
    seconds: 0.2,
    rms: -21,
    make: () =>
      fade(
        laid(0.19, [
          thud(pitch("G4"), pitch("C4"), 0.08, 0.45, 76),
          { x: highBell(pitch("C6"), 0.14), at: 0.045, gain: 0.38 },
        ]),
        0,
        0.06,
      ),
  },
  // A soft falling whoosh.
  {
    name: "delete",
    seconds: 0.24,
    rms: -24,
    make: () => swish(1800, 450, 0.23, 0.9, 0.2, 77),
  },
  // Five fast pips up the pentatonic, from C5 to A5, and a puff of fluff.
  {
    name: "surprise",
    seconds: 0.41,
    rms: -21,
    make: () =>
      laid(0.4, [
        ...["C5", "D5", "E5", "G5", "A5"].map((note, i) => ({
          x: pip(pitch(note), 0.07),
          at: 0.045 * i,
          gain: 0.7 + 0.06 * i,
        })),
        { x: puff(0.16, 78), at: 0.23, gain: 0.5 },
      ]),
  },
];
