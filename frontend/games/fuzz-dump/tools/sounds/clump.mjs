// The sounds of the clump in play, the design's recipes on the house's
// synth: a move a column, a move down, a turn and a turn that had to
// squeeze, a move or turn with no room, a drop, a rest on its own, and the
// pocket.

import { gain, mix, noise } from "@fz/dev/synth";
import {
  air,
  envelope,
  glideThrough,
  hann,
  keyNote,
  mixAtLeast,
  onePole,
  tone,
  tremolo,
} from "./voices.mjs";

/** @import { Signal } from "@fz/dev/synth" */
/** @import { Recipe } from "../build-sounds.mjs" */

/**
 * Returns the tick of a clump moving a column: a short D5 and a breath of
 * air.
 *
 * @returns {Signal}
 */
function move() {
  const seconds = 0.038;
  const body = tone(seconds, keyNote("D5"), 0.3, {
    attack: 0.004,
    decay: 0.03,
    release: 0.006,
  });
  const tick = gain(
    air(seconds, 1800, 1.2, 1),
    envelope(seconds, { attack: 0.003, decay: 0.012, release: 0.006 }),
  );
  return mix([body, { x: tick, gain: 0.6 }]);
}

/**
 * Returns the tick of a clump moved down a row, quieter and lower than a
 * move: a shorter A4.
 *
 * @returns {Signal}
 */
function step() {
  return tone(0.025, keyNote("A4"), 0.25, {
    attack: 0.004,
    decay: 0.022,
    release: 0.005,
  });
}

/**
 * Returns the rising "fwip" of a clump turning a quarter: A4 up to A5 over
 * a rising whoosh.
 *
 * @returns {Signal}
 */
function turn() {
  const seconds = 0.07;
  const sweep = glideThrough(seconds, [
    [0.005, keyNote("A4")],
    [0.05, keyNote("A5")],
  ]);
  const body = tone(seconds, sweep, 0.4, {
    attack: 0.01,
    hold: 0.015,
    decay: 0.06,
    release: 0.012,
  });
  const whoosh = gain(
    air(
      seconds,
      glideThrough(seconds, [
        [0, 1200],
        [0.06, 2600],
      ]),
      1.4,
      2,
    ),
    envelope(seconds, { attack: 0.02, decay: 0.06, release: 0.015 }),
  );
  return mix([body, { x: whoosh, gain: 1.2 }]);
}

/**
 * Returns the squish of a turn that squeezed sideways: the pitch dips from
 * E5 to G4, then pops up to A5, wobbling, over a squelch an octave above.
 *
 * @returns {Signal}
 */
function squeeze() {
  const seconds = 0.11;
  /** @type {readonly (readonly [number, number])[]} */
  const points = [
    [0, keyNote("E5")],
    [0.05, keyNote("G4")],
    [0.095, keyNote("A5")],
  ];
  const body = tremolo(
    tone(seconds, glideThrough(seconds, points), 0.9, {
      attack: 0.008,
      decay: 0.12,
      release: 0.015,
    }),
    34,
    0.25,
  );
  const squelch = gain(
    air(
      seconds,
      glideThrough(
        seconds,
        points.map(([t, f]) => /** @type {const} */ ([t, f * 2])),
      ),
      2,
      3,
    ),
    envelope(seconds, { attack: 0.01, decay: 0.1, release: 0.015 }),
  );
  return mix([body, squelch]);
}

/**
 * Returns the dull "thup" of a move or turn with no room: E4 falling to C4
 * with a puff, all dulled.
 *
 * @returns {Signal}
 */
function refuse() {
  const seconds = 0.06;
  const path = glideThrough(
    seconds,
    [
      [0, keyNote("E4")],
      [0.04, keyNote("C4")],
    ],
    "out",
  );
  const body = tone(seconds, path, 0.6, {
    attack: 0.005,
    decay: 0.05,
    release: 0.01,
  });
  const puff = gain(
    air(seconds, 700, 0.8, 4),
    envelope(seconds, { attack: 0.004, decay: 0.025, release: 0.01 }),
  );
  return onePole(mix([body, { x: puff, gain: 0.8 }]), 1500);
}

/**
 * Returns a clump dropped onto the pile: a breath of air, then a soft thud
 * falling from G4 to C4, and a tick.
 *
 * @returns {Signal}
 */
function drop() {
  const fall = 0.075;
  const breath = gain(
    air(
      fall,
      glideThrough(fall, [
        [0, 900],
        [0.07, 1700],
      ]),
      0.9,
      5,
    ),
    envelope(fall, { attack: 0.055, release: 0.02 }),
  );
  const impact = 0.1;
  const thud = tone(
    impact,
    glideThrough(
      impact,
      [
        [0, keyNote("G4")],
        [0.07, keyNote("C4")],
      ],
      "out",
    ),
    0.7,
    { attack: 0.004, decay: 0.09, release: 0.015 },
  );
  const tick = gain(onePole(noise("white", 0.004, 6), 1500), hann(0.004));
  return mixAtLeast(0.16, [
    { x: breath, gain: 0.8 },
    { x: thud, at: 0.06 },
    { x: tick, at: 0.06, gain: 0.5 },
  ]);
}

/**
 * Returns the soft pat of a clump or a group coming to rest on its own: C5
 * falling to E4, and a brush of air.
 *
 * @returns {Signal}
 */
function land() {
  const seconds = 0.12;
  const path = glideThrough(
    seconds,
    [
      [0, keyNote("C5")],
      [0.05, keyNote("E4")],
    ],
    "out",
  );
  const pat = tone(seconds, path, 0.5, {
    attack: 0.004,
    decay: 0.08,
    release: 0.02,
  });
  const brush = gain(
    air(seconds, 1000, 0.7, 7),
    envelope(seconds, { attack: 0.003, decay: 0.03, release: 0.02 }),
  );
  return mix([pat, { x: brush, gain: 0.8 }]);
}

/**
 * Returns the "foop" of a clump tucked into the pocket or swapped out of
 * it: E5 down to G4 and back, over a breath.
 *
 * @returns {Signal}
 */
function pocket() {
  const seconds = 0.14;
  /** @type {readonly (readonly [number, number])[]} */
  const points = [
    [0, keyNote("E5")],
    [0.06, keyNote("G4")],
    [0.13, keyNote("E5")],
  ];
  const body = tone(seconds, glideThrough(seconds, points), 0.5, {
    attack: 0.012,
    hold: 0.03,
    decay: 0.12,
    release: 0.02,
  });
  const breath = gain(
    air(
      seconds,
      glideThrough(
        seconds,
        points.map(([t, f]) => /** @type {const} */ ([t, f * 2.5])),
      ),
      1.2,
      8,
    ),
    envelope(seconds, { attack: 0.015, decay: 0.12, release: 0.02 }),
  );
  return mix([body, { x: breath, gain: 0.8 }]);
}

/**
 * The clump's recipes, in the sprite's order, each at the design's peak.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  { name: "move", peak: -22, make: move },
  { name: "step", peak: -23.5, make: step },
  { name: "turn", peak: -15, make: turn },
  { name: "squeeze", peak: -12, make: squeeze },
  { name: "refuse", peak: -15, make: refuse },
  { name: "drop", peak: -6, make: drop },
  { name: "land", peak: -15, make: land },
  { name: "pocket", peak: -13, make: pocket },
];
