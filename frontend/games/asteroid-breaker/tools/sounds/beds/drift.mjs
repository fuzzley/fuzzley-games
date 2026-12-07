// The two long drifting beds heard most often, Inner belt and Endless:
// 32-second harmonic pads under wandering air and soft struck chimes.

import { filter, gain, modes, pitch, points, seeded } from "@fz/dev/synth";
import {
  DRIFT,
  air,
  wander,
  pad,
  together,
  comeAndGo,
  leveled,
  strewn,
  roomed,
} from "./parts.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */
/** @import { Signal } from "@fz/dev/synth" */
/** @import { Stereo } from "./parts.mjs" */

/**
 * Returns a soft struck note with a long quiet tail: a muted bell whose
 * octave and twelfth die well before its note does, its strike softened and
 * its highs taken off.
 *
 * @param {number} freq
 * @param {number} ring Seconds its note rings.
 * @param {number} seed
 * @returns {Signal}
 */
function chime(freq, ring, seed) {
  const random = seeded(seed);
  const struck = modes(
    [
      { freq, decay: ring, gain: 1 },
      { freq: freq * 2.002, decay: ring * 0.3, gain: 0.22, phase: random() },
      { freq: freq * 3.01, decay: ring * 0.12, gain: 0.08, phase: random() },
    ],
    ring,
  );
  return filter(
    gain(
      struck,
      points(
        [
          [0, 0],
          [0.012, 1],
          [ring, 1],
        ],
        ring,
      ),
    ),
    "lp",
    1300,
    0.6,
  );
}

/** @type {Recipe} */
export const INNER_BELT = {
  name: "bed-inner-belt",
  about:
    "Under the Inner belt, calm and warm: a soft low pad over a C that stays, drifting over 32 seconds from C and G to A and E, to C, G and D, and home, its middle notes cross-fading and its low ones handing over, under air that wanders and seven soft struck notes far apart.",
  level: "bed",
  loop: true,
  plays: ["the Inner belt, waves 1 to 10"],
  make: (_take, seed) => {
    const how = { harmonics: [1, 0.34, 0.13, 0.05], top: 620 };
    const tones = together([
      // Two low notes a tone or a third apart are mud, so under 165 Hz one
      // leaves before the next comes: G for A, A for G and D, D for C. The
      // low C stays throughout, and is at its faintest under A and E.
      pad(
        [
          { note: "C2", gain: 0.5, depth: 0.35, turn: [0.64, 0.68] },
          {
            note: "G2",
            gain: 0.3,
            span: [15.5, 38],
            swells: 2,
            depth: 0.3,
            turn: [0.2, 0.3],
          },
          {
            note: "A2",
            gain: 0.42,
            span: [4.5, 17],
            swells: 2,
            depth: 0.25,
            turn: [0.7, 0.6],
          },
          {
            note: "C3",
            gain: 0.36,
            span: [26, 37.5],
            depth: 0.3,
            turn: [0.9, 0.8],
          },
          {
            note: "D3",
            gain: 0.3,
            span: [16.5, 27.5],
            swells: 2,
            depth: 0.3,
            turn: [0.15, 0.25],
          },
        ],
        DRIFT,
        seed,
        { ...how, edge: 3.5, twin: 0.2 },
      ),
      pad(
        [
          {
            note: "G3",
            gain: 0.26,
            span: [13.5, 40.5],
            swells: 3,
            depth: 0.45,
            turn: [0.1, 0.4],
          },
          {
            note: "C4",
            gain: 0.13,
            span: [24.5, 40],
            swells: 2,
            depth: 0.5,
            turn: [0.4, 0.7],
            lean: [1, 0.7],
          },
          {
            note: "G4",
            gain: 0.12,
            span: [14, 39.5],
            swells: 3,
            depth: 0.7,
            turn: [0.75, 0.4],
            lean: [0.7, 1],
          },
          {
            note: "D4",
            gain: 0.14,
            span: [14.5, 29],
            swells: 2,
            depth: 0.5,
            turn: [0.45, 0.15],
            lean: [0.75, 1],
          },
          {
            note: "E3",
            gain: 0.32,
            span: [3.5, 18.5],
            swells: 3,
            depth: 0.4,
            turn: [0.5, 0.2],
          },
          {
            note: "A3",
            gain: 0.16,
            span: [4, 18],
            swells: 2,
            depth: 0.5,
            turn: [0.8, 1.1],
            lean: [1, 0.7],
          },
          {
            note: "E4",
            gain: 0.13,
            span: [4.5, 19],
            swells: 3,
            depth: 0.6,
            turn: [0.35, 0.7],
            lean: [0.7, 1],
          },
        ],
        DRIFT,
        seed + 1,
        { ...how, edge: 4.5, twin: 0.4 },
      ),
    ]);
    const breath = /** @type {Stereo} */ (
      [0, 1].map((ear) => {
        const band = wander(seed + 10 + ear);
        const swell = wander(seed + 20 + ear);
        // Heard, the air was a static hiss: too bright, too loud and
        // never gone. It is now a low breath under 1.2 kHz that comes in
        // slow swells and is silent between them.
        return air("pink", DRIFT, seed + 2 + ear, {
          cutoff: (share) => 520 * 2 ** (0.4 * band(share)),
          q: 0.9,
          top: 1200,
          level: (share) => comeAndGo(swell(share)),
        });
      })
    );
    const notes = strewn(
      [
        {
          x: chime(pitch("G4"), 3.4, seed + 30),
          at: 2.7,
          where: -0.45,
          db: -16,
        },
        {
          x: chime(pitch("E5"), 2.8, seed + 31),
          at: 7.9,
          where: 0.5,
          db: -19,
        },
        {
          x: chime(pitch("A4"), 3.6, seed + 32),
          at: 12.3,
          where: 0.15,
          db: -16,
        },
        {
          x: chime(pitch("C5"), 3, seed + 33),
          at: 15.1,
          where: -0.6,
          db: -18,
        },
        {
          x: chime(pitch("D5"), 3.2, seed + 34),
          at: 20.6,
          where: 0.35,
          db: -17,
        },
        {
          x: chime(pitch("E4"), 3.8, seed + 35),
          at: 24.2,
          where: -0.2,
          db: -16,
        },
        {
          x: chime(pitch("C4"), 4, seed + 36),
          at: 28.9,
          where: 0.1,
          db: -17,
        },
      ],
      DRIFT,
    );
    return together([
      leveled(tones, -14),
      roomed(together([notes, leveled(breath, -38)]), DRIFT, {
        decay: 2.4,
        mix: 0.5,
        damp: 0.65,
        size: 1.5,
      }),
    ]);
  },
};

/** @type {Recipe} */
export const ENDLESS = {
  name: "bed-endless",
  about:
    "Under Endless, deep and open: a deep C that barely moves, a second soft voice that wanders over 32 seconds through G, A and E about middle C and then leaves the C alone, each note leaning to its own ear, faint air, and five muted bells far apart in a long room.",
  level: "bed",
  loop: true,
  plays: ["Endless, from wave 31"],
  make: (_take, seed) => {
    const how = { harmonics: [1, 0.32, 0.12, 0.05], top: 620, edge: 5 };
    const tones = together([
      // The deep C sits in the middle and barely moves; the width is the
      // second voice's, whose notes lean each to an ear.
      pad(
        [
          { note: "C1", gain: 0.2, depth: 0.2, turn: [0.1, 0.15] },
          { note: "C2", gain: 0.6, depth: 0.25, turn: [0.5, 0.56] },
          { note: "C3", gain: 0.2, swells: 2, depth: 0.5, turn: [0.3, 0.45] },
        ],
        DRIFT,
        seed,
        { ...how, twin: 0.08 },
      ),
      pad(
        [
          {
            note: "C4",
            gain: 0.13,
            swells: 3,
            depth: 0.8,
            turn: [0.7, 0.2],
            lean: [0.7, 1],
          },
          { note: "G2", gain: 0.22, span: [1.5, 13.5], lean: [1, 0.75] },
          {
            note: "G3",
            gain: 0.2,
            span: [1.5, 13.5],
            swells: 2,
            depth: 0.4,
            turn: [0.2, 0.5],
            lean: [0.6, 1],
          },
          {
            note: "G4",
            gain: 0.2,
            span: [2, 14],
            swells: 3,
            depth: 0.5,
            turn: [0.6, 0.2],
            lean: [1, 0.5],
          },
          {
            note: "A3",
            gain: 0.22,
            span: [8.5, 22],
            swells: 2,
            depth: 0.4,
            turn: [0.6, 0.3],
            lean: [0.6, 1],
          },
          {
            note: "A4",
            gain: 0.185,
            span: [9, 22.5],
            swells: 3,
            depth: 0.5,
            turn: [0.1, 0.5],
            lean: [1, 0.5],
          },
          { note: "E3", gain: 0.22, span: [17, 30.5], lean: [1, 0.7] },
          {
            note: "E4",
            gain: 0.235,
            span: [17.5, 31],
            swells: 2,
            depth: 0.5,
            turn: [0.9, 0.5],
            lean: [0.6, 1],
          },
        ],
        DRIFT,
        seed + 1,
        { ...how, twin: 0.45 },
      ),
    ]);
    const halo = /** @type {Stereo} */ (
      [0, 1].map((ear) => {
        const band = wander(seed + 10 + ear);
        const swell = wander(seed + 20 + ear);
        // As the Inner belt's: a low breath in swells, where a hiss was.
        return air("pink", DRIFT, seed + 2 + ear, {
          cutoff: (share) => 380 * 2 ** (0.4 * band(share)),
          q: 0.9,
          top: 900,
          level: (share) => comeAndGo(swell(share)),
        });
      })
    );
    const bells = strewn(
      [
        {
          x: chime(pitch("E5"), 4.5, seed + 30),
          at: 4.3,
          where: -0.65,
          db: -17,
        },
        {
          x: chime(pitch("G4"), 5, seed + 31),
          at: 10.9,
          where: 0.6,
          db: -16,
        },
        {
          x: chime(pitch("C5"), 4.2, seed + 32),
          at: 15.6,
          where: -0.25,
          db: -18,
        },
        {
          x: chime(pitch("A4"), 5, seed + 33),
          at: 22.4,
          where: 0.7,
          db: -16,
        },
        {
          x: chime(pitch("D5"), 4.4, seed + 34),
          at: 27.8,
          where: -0.5,
          db: -18,
        },
      ],
      DRIFT,
    );
    return together([
      leveled(tones, -14),
      roomed(together([bells, leveled(halo, -40)]), DRIFT, {
        decay: 4.5,
        mix: 0.6,
        damp: 0.6,
        size: 1.9,
      }),
    ]);
  },
};
