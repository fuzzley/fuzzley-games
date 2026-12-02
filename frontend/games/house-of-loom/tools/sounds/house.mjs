// The house's sounds, all wood and cloth: the house opening, a room
// entered, its walls, floor, rug and window changed, a thing hung on its
// wall and one from its ceiling, furniture set down and a thing taken out,
// and the loom weaving a gift.

import { fade, filter, glide, mix, osc, pitch, unit } from "@fz/dev/synth";
import {
  click,
  highBell,
  laid,
  pat,
  plucked,
  softBell,
  softSquare,
  swelled,
  swish,
  thud,
  tick,
  tremolo,
  weaving,
  wood,
} from "./voices.mjs";

/** @import { Recipe } from "../build-sounds.mjs" */

/**
 * The house's recipes, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  // G4, C5 and E5 rising, like a music box muffled in felt.
  {
    name: "house",
    seconds: 0.57,
    rms: -20.3,
    room: 1.4,
    make: () => {
      const rise = ["G4", "C5", "E5"].flatMap((note, i) => [
        { x: softBell(pitch(note), 0.3), at: 0.13 * i, gain: 0.8 + 0.1 * i },
        { x: tick(pitch(note), 0.02, 0.7, 80 + i), at: 0.13 * i, gain: 0.25 },
      ]);
      return fade(filter(laid(0.56, rise), "lp", 1600, 0.7), 0, 0.2);
    },
  },
  // A low wooden knock and the soft swing of a door.
  {
    name: "door",
    seconds: 0.22,
    rms: -22,
    make: () =>
      laid(0.21, [
        { x: wood(pitch("C4"), 0.1, 83), gain: 0.9 },
        { x: swish(350, 800, 0.15, 0.9, 0.4, 84), at: 0.05, gain: 0.6 },
      ]),
  },
  // A roller's swish that rises a little and ends on a faint C5 pat.
  {
    name: "paint",
    seconds: 0.27,
    rms: -24.8,
    make: () =>
      laid(0.26, [
        { x: swish(600, 1150, 0.2, 1.2, 0.4, 85), gain: 0.9 },
        { x: pat(pitch("C5"), 86), at: 0.2, gain: 0.3 },
      ]),
  },
  // Three quick wooden pats falling from G4 to C4, like boards laid down.
  {
    name: "floor-on",
    seconds: 0.25,
    rms: -22,
    make: () =>
      laid(
        0.24,
        ["G4", "E4", "C4"].map((note, i) => ({
          x: wood(pitch(note), 0.1, 187 + i),
          at: 0.07 * i,
          gain: 1 - 0.1 * i,
        })),
      ),
  },
  // A low flump, cloth that opens, and a soft pat on G4.
  {
    name: "rug-on",
    seconds: 0.29,
    rms: -24.5,
    make: () =>
      laid(0.28, [
        { x: thud(pitch("E4"), pitch("C4"), 0.07, 0.4, 90), gain: 0.8 },
        { x: swish(450, 1400, 0.17, 0.8, 0.6, 291), at: 0.04, gain: 0.7 },
        { x: pat(pitch("G4"), 92), at: 0.215, gain: 0.7 },
      ]),
  },
  // Cloth that closes, then a soft pat on E4.
  {
    name: "rug-off",
    seconds: 0.16,
    rms: -24.9,
    make: () =>
      laid(0.15, [
        { x: swish(1400, 450, 0.1, 0.8, 0.3, 352), gain: 0.7 },
        { x: pat(pitch("E4"), 94), at: 0.085, gain: 0.7 },
      ]),
  },
  // A curtain's swish and a tiny glassy tick on E5.
  {
    name: "window-on",
    seconds: 0.2,
    rms: -24.8,
    make: () =>
      laid(0.19, [
        { x: swish(700, 1700, 0.12, 1, 0.45, 95), gain: 0.7 },
        {
          x: plucked(softBell(pitch("E5"), 0.09), 0.003),
          at: 0.095,
          gain: 0.6,
        },
      ]),
  },
  // A small tap and a short wooden ring on D5.
  {
    name: "hang",
    seconds: 0.165,
    rms: -23,
    make: () =>
      laid(0.155, [
        { x: tick(pitch("A4"), 0.025, 0.7, 96), gain: 0.5 },
        { x: wood(pitch("D5"), 0.12, 97), at: 0.03, gain: 0.9 },
      ]),
  },
  // Three very soft ticks of a chain, into a soft bell on A5.
  {
    name: "above-on",
    seconds: 0.26,
    rms: -24.8,
    room: 1.2,
    make: () =>
      fade(
        laid(0.25, [
          ...[0, 0.028, 0.052].map((at, i) => ({
            x: click(2400 + 300 * i, 0.012, 98 + i),
            at,
            gain: 0.22,
          })),
          { x: highBell(pitch("A5"), 0.17), at: 0.075, gain: 0.9 },
        ]),
        0,
        0.08,
      ),
  },
  // A padded thump on C4 with a tiny wooden creak after it.
  {
    name: "place",
    seconds: 0.21,
    rms: -21.7,
    make: () => {
      const strain = glide(pitch("E4"), pitch("G4"), 0.05, 0.06);
      const rub = filter(softSquare(strain, 0.06), "bp", 1000, 2);
      const creak = unit(tremolo(swelled(rub, 0.01, 0.03), 0.9, 70));
      return laid(0.2, [
        thud(pitch("G4"), pitch("C4"), 0.09, 0.35, 134),
        { x: creak, at: 0.11, gain: 0.12 },
      ]);
    },
  },
  // A soft lift on a note falling from G4 to C4.
  {
    name: "place-off",
    seconds: 0.12,
    rms: -23,
    make: () => {
      const fall = glide(pitch("G4"), pitch("C4"), 0.07, 0.1);
      const above = glide(pitch("G5"), pitch("C5"), 0.07, 0.1);
      const note = mix([
        osc("sine", fall, 0.1),
        { x: osc("tri", fall, 0.1), gain: 0.5 },
        { x: osc("sine", above, 0.1), gain: 0.3 },
      ]);
      return mix([
        swelled(note, 0.008, 0.07),
        { x: tick(pitch("G4"), 0.02, 0.8, 102), gain: 0.25 },
      ]);
    },
  },
  // Two wooden clacks with a shuttle's swish between them, then C5, E5 and
  // G5 rising on the bell.
  {
    name: "loom",
    seconds: 0.73,
    rms: -21.5,
    room: 1.3,
    make: () => {
      const rise = ["C5", "E5", "G5"].map((note, i) => {
        const at = 0.32 + 0.09 * i;
        return {
          x: softBell(pitch(note), 0.72 - at),
          at,
          gain: 0.7 + 0.05 * i,
        };
      });
      return fade(laid(0.72, [weaving(), ...rise]), 0, 0.18);
    },
  },
];
