/**
 * The recipes for every sound the game plays, made on the instrument in
 * `synth.mjs`. Each recipe is deterministic and returns mono samples at
 * `RATE` that start and end at silence.
 */

import {
  RATE,
  biquad,
  envelope,
  fade,
  fm,
  glide,
  hann,
  lowpass,
  mix,
  noise,
  normalize,
  ramp,
  rng,
  room,
  sine,
  times,
  tremolo,
} from "./synth.mjs";

/** @import { Layer, Shape } from "./synth.mjs" */

/**
 * Playback rates for chain steps 1 to 8, climbing C major pentatonic from
 * the root; equal-tempered, so a raised bell agrees with the notes the
 * other sounds play.
 *
 * @type {readonly number[]}
 */
export const LADDER = [0, 2, 4, 7, 9, 12, 14, 16].map(
  (semitones) => 2 ** (semitones / 12),
);

/** @type {Readonly<Record<string, number>>} */
const PENTATONIC = { C: 0, D: 2, E: 4, G: 7, A: 9 };

/**
 * Returns the equal-tempered frequency of a note of C major pentatonic,
 * such as "E5", and throws for any other note, so no tone can clash.
 *
 * @param {string} name
 * @returns {number}
 */
function note(name) {
  const match = /^([A-G])(\d)$/.exec(name);
  const step = match ? PENTATONIC[match[1]] : undefined;
  if (!match || step === undefined) {
    throw new Error(`${name} is not a note of C major pentatonic`);
  }
  return 440 * 2 ** ((12 * (Number(match[2]) + 1) + step - 69) / 12);
}

/**
 * Returns samples faded to exact silence at both ends and scaled to a peak
 * in dBFS.
 *
 * @param {Float32Array} x
 * @param {number} peakDb
 * @param {number} [fadeOut] in seconds, longer for a room's tail
 * @returns {Float32Array}
 */
function finish(x, peakDb, fadeOut = 0.003) {
  fade(x, 0.001, fadeOut);
  return normalize(x, peakDb);
}

/**
 * Returns a soft tone: a sine with a touch of its harmonics, shaped by an
 * envelope.
 *
 * @param {number} seconds
 * @param {number | Float32Array} freq
 * @param {number} warmth the FM index; 0 is a pure sine, 1 round and full
 * @param {Shape} shape
 * @returns {Float32Array}
 */
function tone(seconds, freq, warmth, shape) {
  return times(fm(seconds, freq, 1, warmth), envelope(seconds, shape));
}

/**
 * Returns a soft bell note: an FM body whose brightness fades fast, its
 * octave, a slightly detuned twin that makes it shimmer and a faint strike.
 *
 * @param {number} freq
 * @param {number} seconds
 * @param {{ bright?: number, ring?: number, attack?: number, strike?: number }} [voice]
 *   `ring` is the time in seconds to fall by 60 dB
 * @returns {Float32Array}
 */
function bell(
  freq,
  seconds,
  { bright = 1.3, ring = seconds, attack = 0.005, strike = 0.05 } = {},
) {
  const body = fm(seconds, freq, 1, ramp(seconds, bright, 0.12, 0.06));
  times(body, envelope(seconds, { attack, decay: ring }));
  const octave = times(
    sine(seconds, freq * 2),
    envelope(seconds, { attack, decay: ring * 0.4 }),
  );
  const twin = times(
    sine(seconds, freq * 1.0017, 0.25),
    envelope(seconds, { attack: attack * 3, decay: ring * 1.2 }),
  );
  const ping = times(
    sine(seconds, freq * 4),
    envelope(seconds, { attack, decay: 0.05 }),
  );
  return mix([
    { signal: body },
    { signal: octave, gain: 0.3 },
    { signal: twin, gain: 0.25 },
    { signal: ping, gain: strike },
  ]);
}

/**
 * Returns breathy noise band-passed around a center that may move, with
 * its top rolled off steeply so it never hisses on a phone speaker.
 *
 * @param {number} seconds
 * @param {number | Float32Array} center in hertz
 * @param {number} q
 * @param {number} seed
 * @returns {Float32Array}
 */
function air(seconds, center, q, seed) {
  const x = noise(seconds, seed);
  biquad(x, "bandpass", center, q);
  biquad(x, "lowpass", 3200);
  biquad(x, "lowpass", 3200);
  return biquad(x, "highpass", 220);
}

/**
 * Returns one crackle, a few cycles of a sine under a Hann window.
 *
 * @param {number} seconds
 * @param {number} freq
 * @param {number} phase in turns
 * @returns {Float32Array}
 */
function grain(seconds, freq, phase) {
  return times(sine(seconds, freq, phase), hann(seconds));
}

/**
 * Returns a scatter of crackles whose pitch climbs from one band to
 * another, in clusters evenly spread over a span of time.
 *
 * @param {number} seconds
 * @param {number} clusters
 * @param {[number, number]} band the center frequencies at the start and
 *   end, in hertz
 * @param {number} seed
 * @returns {Float32Array}
 */
function crackles(seconds, clusters, band, seed) {
  const random = rng(seed);
  /** @type {Layer[]} */
  const layers = [];
  const spacing = seconds / clusters;
  for (let cluster = 0; cluster < clusters; cluster++) {
    const progress = cluster / Math.max(1, clusters - 1);
    const center = band[0] * (band[1] / band[0]) ** progress;
    const count = 2 + Math.floor(random() * 3);
    for (let k = 0; k < count; k++) {
      const length = 0.0016 + random() * 0.0018;
      layers.push({
        signal: grain(length, center * (0.8 + 0.4 * random()), random()),
        at: cluster * spacing + random() * spacing * 0.8,
        gain: (0.45 + 0.55 * random()) * (k === 0 ? 1 : 0.6),
      });
    }
  }
  return biquad(mix(layers, seconds), "lowpass", 3600);
}

/**
 * Returns the tick of a clump moving one column.
 *
 * @returns {Float32Array}
 */
function move() {
  const seconds = 0.038;
  const body = tone(seconds, note("D5"), 0.3, {
    attack: 0.004,
    decay: 0.03,
    release: 0.006,
  });
  const tick = times(
    air(seconds, 1800, 1.2, 1),
    envelope(seconds, { attack: 0.003, decay: 0.012, release: 0.006 }),
  );
  return finish(mix([{ signal: body }, { signal: tick, gain: 0.6 }]), -22);
}

/**
 * Returns the tick of a clump moved down one row, quieter and lower than a
 * move.
 *
 * @returns {Float32Array}
 */
function step() {
  const seconds = 0.025;
  const body = tone(seconds, note("A4"), 0.25, {
    attack: 0.004,
    decay: 0.022,
    release: 0.005,
  });
  return finish(body, -23.5);
}

/**
 * Returns the rising "fwip" of a clump turning a quarter.
 *
 * @returns {Float32Array}
 */
function turn() {
  const seconds = 0.07;
  const sweep = glide(seconds, [
    [0.005, note("A4")],
    [0.05, note("A5")],
  ]);
  const body = tone(seconds, sweep, 0.4, {
    attack: 0.01,
    hold: 0.015,
    decay: 0.06,
    release: 0.012,
  });
  const whoosh = times(
    air(
      seconds,
      glide(seconds, [
        [0, 1200],
        [0.06, 2600],
      ]),
      1.4,
      2,
    ),
    envelope(seconds, { attack: 0.02, decay: 0.06, release: 0.015 }),
  );
  return finish(mix([{ signal: body }, { signal: whoosh, gain: 1.2 }]), -15);
}

/**
 * Returns the squish of a turn that squeezed sideways: the pitch dips, then
 * pops back up.
 *
 * @returns {Float32Array}
 */
function squeeze() {
  const seconds = 0.11;
  const points = /** @type {Array<[number, number]>} */ ([
    [0, note("E5")],
    [0.05, note("G4")],
    [0.095, note("A5")],
  ]);
  const body = tone(seconds, glide(seconds, points), 0.9, {
    attack: 0.008,
    decay: 0.12,
    release: 0.015,
  });
  tremolo(body, 34, 0.25);
  const squelch = times(
    air(
      seconds,
      glide(
        seconds,
        points.map(([t, f]) => [t, f * 2]),
      ),
      2,
      3,
    ),
    envelope(seconds, { attack: 0.01, decay: 0.1, release: 0.015 }),
  );
  return finish(mix([{ signal: body }, { signal: squelch, gain: 1 }]), -12);
}

/**
 * Returns the dull "thup" of a move or turn with no room.
 *
 * @returns {Float32Array}
 */
function refuse() {
  const seconds = 0.06;
  const path = glide(
    seconds,
    [
      [0, note("E4")],
      [0.04, note("C4")],
    ],
    "out",
  );
  const body = tone(seconds, path, 0.6, {
    attack: 0.005,
    decay: 0.05,
    release: 0.01,
  });
  const puff = times(
    air(seconds, 700, 0.8, 4),
    envelope(seconds, { attack: 0.004, decay: 0.025, release: 0.01 }),
  );
  const out = mix([{ signal: body }, { signal: puff, gain: 0.8 }]);
  return finish(lowpass(out, 1500), -15);
}

/**
 * Returns a clump dropped to the pile: a breath of air, then a soft thud.
 *
 * @returns {Float32Array}
 */
function drop() {
  const fall = 0.075;
  const breath = times(
    air(
      fall,
      glide(fall, [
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
    glide(
      impact,
      [
        [0, note("G4")],
        [0.07, note("C4")],
      ],
      "out",
    ),
    0.7,
    { attack: 0.004, decay: 0.09, release: 0.015 },
  );
  const tick = times(lowpass(noise(0.004, 6), 1500), hann(0.004));
  return finish(
    mix(
      [
        { signal: breath, gain: 0.8 },
        { signal: thud, at: 0.06 },
        { signal: tick, at: 0.06, gain: 0.5 },
      ],
      0.16,
    ),
    -6,
  );
}

/**
 * Returns the soft pat of a clump or group coming to rest on its own.
 *
 * @returns {Float32Array}
 */
function land() {
  const seconds = 0.12;
  const path = glide(
    seconds,
    [
      [0, note("C5")],
      [0.05, note("E4")],
    ],
    "out",
  );
  const pat = tone(seconds, path, 0.5, {
    attack: 0.004,
    decay: 0.08,
    release: 0.02,
  });
  const brush = times(
    air(seconds, 1000, 0.7, 7),
    envelope(seconds, { attack: 0.003, decay: 0.03, release: 0.02 }),
  );
  return finish(mix([{ signal: pat }, { signal: brush, gain: 0.8 }]), -15);
}

/**
 * Returns the "foop" of a clump tucked into the pocket or swapped out:
 * down, then up.
 *
 * @returns {Float32Array}
 */
function pocket() {
  const seconds = 0.14;
  const points = /** @type {Array<[number, number]>} */ ([
    [0, note("E5")],
    [0.06, note("G4")],
    [0.13, note("E5")],
  ]);
  const body = tone(seconds, glide(seconds, points), 0.5, {
    attack: 0.012,
    hold: 0.03,
    decay: 0.12,
    release: 0.02,
  });
  const breath = times(
    air(
      seconds,
      glide(
        seconds,
        points.map(([t, f]) => [t, f * 2.5]),
      ),
      1.2,
      8,
    ),
    envelope(seconds, { attack: 0.015, decay: 0.12, release: 0.02 }),
  );
  return finish(mix([{ signal: body }, { signal: breath, gain: 0.8 }]), -13);
}

/**
 * Returns the bell for one row cleared.
 *
 * @returns {Float32Array}
 */
function rowOne() {
  const out = room(bell(note("C5"), 0.55, { ring: 0.75 }), {
    mix: 0.18,
    decay: 0.45,
    tail: 0.08,
  });
  return finish(out, -10, 0.04);
}

/**
 * Returns the bell for two rows cleared at once: C5 and E5.
 *
 * @returns {Float32Array}
 */
function rowTwo() {
  const out = mix([
    { signal: bell(note("C5"), 0.62, { ring: 0.85 }) },
    { signal: bell(note("E5"), 0.59, { ring: 0.8 }), at: 0.03, gain: 0.85 },
  ]);
  return finish(room(out, { mix: 0.18, decay: 0.5, tail: 0.08 }), -6, 0.04);
}

/**
 * Returns the bell for three rows cleared at once: C5, E5 and G5.
 *
 * @returns {Float32Array}
 */
function rowThree() {
  const out = mix([
    { signal: bell(note("C5"), 0.7, { ring: 0.95 }) },
    { signal: bell(note("E5"), 0.67, { ring: 0.9 }), at: 0.03, gain: 0.85 },
    { signal: bell(note("G5"), 0.64, { ring: 0.85 }), at: 0.06, gain: 0.75 },
  ]);
  return finish(room(out, { mix: 0.2, decay: 0.5, tail: 0.08 }), -4.5, 0.04);
}

/**
 * Returns the big bell for four rows cleared at once: C5, E5, G5 and C6
 * strummed, with a little shimmer over them.
 *
 * @returns {Float32Array}
 */
function rowFour() {
  const shimmer = mix([
    {
      signal: tremolo(
        tone(0.7, note("G6"), 0.1, { attack: 0.12, decay: 0.7, release: 0.1 }),
        7,
        0.6,
      ),
    },
    {
      signal: tremolo(
        tone(0.65, note("C7"), 0.05, {
          attack: 0.12,
          decay: 0.6,
          release: 0.1,
        }),
        9,
        0.6,
        0.3,
      ),
      at: 0.05,
      gain: 0.7,
    },
  ]);
  const out = mix([
    { signal: bell(note("C5"), 0.85, { ring: 1.1 }) },
    { signal: bell(note("E5"), 0.8, { ring: 1.05 }), at: 0.05, gain: 0.85 },
    { signal: bell(note("G5"), 0.75, { ring: 1 }), at: 0.1, gain: 0.75 },
    { signal: bell(note("C6"), 0.75, { ring: 1 }), at: 0.15, gain: 0.7 },
    { signal: shimmer, at: 0.17, gain: 0.12 },
  ]);
  return finish(room(out, { mix: 0.22, decay: 0.6, tail: 0.1 }), -4, 0.05);
}

/**
 * Returns static running along a row from wall to wall: sparse soft
 * crackles that rise a little.
 *
 * @returns {Float32Array}
 */
function crackle() {
  const out = crackles(0.25, 8, [1300, 2100], 17);
  const lead = mix([{ signal: out, at: 0.008 }], 0.27);
  times(lead, envelope(0.27, { attack: 0.015, release: 0.02 }));
  return finish(room(lead, { mix: 0.15, decay: 0.12, tail: 0.02 }), -10);
}

/**
 * Returns the small rising "bip" of one fuzzball frizzing up and hopping
 * off.
 *
 * @returns {Float32Array}
 */
function hop() {
  const seconds = 0.05;
  const path = glide(
    seconds,
    [
      [0, note("D5")],
      [0.04, note("D6")],
    ],
    "out",
  );
  const body = tone(seconds, path, 0.35, {
    attack: 0.005,
    decay: 0.05,
    release: 0.01,
  });
  return finish(body, -14);
}

/**
 * Returns the light upward "whee" of a fall filling another row.
 *
 * @returns {Float32Array}
 */
function chain() {
  const seconds = 0.2;
  const path = glide(
    seconds,
    [
      [0, note("C5")],
      [0.17, note("G6")],
    ],
    "in",
  );
  const whee = tone(seconds, path, 0.3, {
    attack: 0.02,
    hold: 0.08,
    decay: 0.2,
    release: 0.03,
  });
  const breeze = times(
    air(
      seconds,
      glide(
        seconds,
        [
          [0, 1000],
          [0.17, 2600],
        ],
        "in",
      ),
      1.2,
      9,
    ),
    envelope(seconds, { attack: 0.04, decay: 0.2, release: 0.03 }),
  );
  const out = mix([{ signal: whee }, { signal: breeze, gain: 0.6 }]);
  return finish(room(out, { mix: 0.12, decay: 0.25, tail: 0.04 }), -10, 0.02);
}

/**
 * Returns the level-up: two rising bell notes, G5 then C6.
 *
 * @returns {Float32Array}
 */
function level() {
  const out = mix([
    { signal: bell(note("G5"), 0.3) },
    { signal: bell(note("C6"), 0.32), at: 0.13 },
  ]);
  return finish(room(out, { mix: 0.18, decay: 0.4, tail: 0.04 }), -8, 0.03);
}

/**
 * Returns the friendly three-note figure of a new shape joining the deal:
 * E5, G5, A5.
 *
 * @returns {Float32Array}
 */
function arrive() {
  const voice = { bright: 0.9, attack: 0.006, strike: 0.03 };
  const out = mix([
    { signal: bell(note("E5"), 0.28, voice) },
    { signal: bell(note("G5"), 0.28, voice), at: 0.1, gain: 0.9 },
    { signal: bell(note("A5"), 0.3, voice), at: 0.2, gain: 0.95 },
  ]);
  return finish(room(out, { mix: 0.18, decay: 0.35, tail: 0.06 }), -8, 0.03);
}

/**
 * Returns the soft rising shimmer, with a few crackles in it, of the static
 * meter filling.
 *
 * @returns {Float32Array}
 */
function staticFull() {
  const seconds = 0.6;
  const names = ["C6", "E6", "G6", "C7"];
  /** @type {Layer[]} */
  const layers = [];
  for (let k = 0; k < names.length; k++) {
    const length = seconds - k * 0.08;
    const voice = tone(length, note(names[k]), 0.2, {
      attack: 0.16,
      decay: 0.55,
      release: 0.08,
    });
    layers.push({
      signal: tremolo(voice, 9 + 2.3 * k, 0.5, k / 4),
      at: k * 0.08,
      gain: 1 - 0.18 * k,
    });
  }
  layers.push({
    signal: crackles(0.36, 6, [1600, 2400], 23),
    at: 0.12,
    gain: 1.4,
  });
  const out = mix(layers, seconds);
  return finish(room(out, { mix: 0.2, decay: 0.4, tail: 0.05 }), -6.5, 0.04);
}

/**
 * Returns the board being shaken: a soft low rattle of 12 shakes at 14 a
 * second, fading out.
 *
 * @returns {Float32Array}
 */
function shake() {
  const seconds = 0.9;
  const random = rng(29);
  /** @type {Layer[][]} */
  const sides = [[], []];
  /** @type {Layer[]} */
  const knocks = [];
  for (let k = 0; k < 12; k++) {
    const start = 0.01 + k / 14;
    const strength = Math.exp(-k * 0.17);
    for (let g = 0; g < 5; g++) {
      const length = 0.004 + random() * 0.004;
      sides[k % 2].push({
        signal: times(noise(length, 100 + 8 * k + g), hann(length)),
        at: start + random() * 0.03,
        gain: strength * (0.5 + 0.5 * random()),
      });
    }
    knocks.push({
      signal: tone(0.05, note("C4"), 0.5, {
        attack: 0.006,
        decay: 0.045,
        release: 0.01,
      }),
      at: start,
      gain: strength,
    });
  }
  const out = mix(
    [
      { signal: biquad(mix(sides[0], seconds), "bandpass", 560, 1.1) },
      { signal: biquad(mix(sides[1], seconds), "bandpass", 760, 1.1) },
      { signal: mix(knocks, seconds), gain: 0.25 },
    ],
    seconds,
  );
  biquad(out, "lowpass", 2400);
  biquad(out, "highpass", 160);
  times(out, envelope(out.length / RATE, { attack: 0.008, release: 0.1 }));
  return finish(out, -6);
}

/**
 * Returns the soft knock of one fuzzball tumbling into a hole, lower than a
 * hop.
 *
 * @returns {Float32Array}
 */
function tumble() {
  const seconds = 0.045;
  const path = glide(
    seconds,
    [
      [0, note("G4")],
      [0.035, note("D4")],
    ],
    "out",
  );
  const knock = tone(seconds, path, 0.6, {
    attack: 0.004,
    decay: 0.04,
    release: 0.008,
  });
  const tap = times(
    air(seconds, 900, 0.8, 10),
    envelope(seconds, { attack: 0.003, decay: 0.015, release: 0.008 }),
  );
  return finish(mix([{ signal: knock }, { signal: tap, gain: 0.7 }]), -14);
}

/**
 * Returns the nudge of the pile nearing the rim: two low soft pulses.
 *
 * @returns {Float32Array}
 */
function worry() {
  const shape = { attack: 0.02, hold: 0.02, decay: 0.16, release: 0.03 };
  const out = mix(
    [
      { signal: tone(0.16, note("C4"), 1, shape) },
      { signal: tone(0.16, note("C4"), 1, shape), at: 0.18, gain: 0.8 },
    ],
    0.35,
  );
  return finish(out, -11);
}

/**
 * Returns the soft falling sigh of air of the pile leaving danger.
 *
 * @returns {Float32Array}
 */
function relief() {
  const seconds = 0.3;
  const sigh = times(
    air(
      seconds,
      glide(
        seconds,
        [
          [0, 2200],
          [0.28, 600],
        ],
        "out",
      ),
      1,
      11,
    ),
    envelope(seconds, { attack: 0.07, decay: 0.3, release: 0.05 }),
  );
  const hum = tone(
    seconds,
    glide(
      seconds,
      [
        [0, note("G5")],
        [0.25, note("C5")],
      ],
      "out",
    ),
    0.1,
    { attack: 0.06, decay: 0.3, release: 0.05 },
  );
  return finish(mix([{ signal: sigh }, { signal: hum, gain: 0.08 }]), -8);
}

/**
 * Returns the end of a game: three soft falling notes, A4, G4 and E4, that
 * settle over a quiet C4.
 *
 * @returns {Float32Array}
 */
function over() {
  const voice = { bright: 0.7, attack: 0.012, strike: 0 };
  const out = mix([
    { signal: bell(note("A4"), 0.5, voice) },
    { signal: bell(note("G4"), 0.5, voice), at: 0.26, gain: 0.9 },
    { signal: bell(note("E4"), 0.58, voice), at: 0.52, gain: 0.85 },
    { signal: bell(note("C4"), 0.56, voice), at: 0.54, gain: 0.4 },
  ]);
  return finish(room(out, { mix: 0.2, decay: 0.6, tail: 0.05 }), -8, 0.05);
}

/**
 * Returns a new best score: a rising pentatonic run with a little sparkle
 * at the top.
 *
 * @returns {Float32Array}
 */
function best() {
  const run = ["C5", "D5", "E5", "G5", "A5", "C6"];
  /** @type {Layer[]} */
  const layers = [];
  for (let k = 0; k < run.length; k++) {
    const last = k === run.length - 1;
    layers.push({
      signal: bell(note(run[k]), last ? 0.75 : 0.32, { bright: 1 }),
      at: k * 0.07,
      gain: 0.8 + 0.04 * k,
    });
  }
  const sparkle = ["E6", "G6", "C7", "E7"];
  for (let k = 0; k < sparkle.length; k++) {
    layers.push({
      signal: tremolo(
        tone(0.3, note(sparkle[k]), 0.1, { attack: 0.006, decay: 0.3 }),
        11,
        0.4,
        k / 4,
      ),
      at: 0.42 + k * 0.045,
      gain: 0.22,
    });
  }
  const out = mix(layers, 1.15);
  return finish(room(out, { mix: 0.2, decay: 0.5, tail: 0.06 }), -5, 0.05);
}

/**
 * Returns the soft two-note "ready" of a game starting: C5, then G5.
 *
 * @returns {Float32Array}
 */
function start() {
  const voice = { bright: 0.8, attack: 0.006, strike: 0.03 };
  const out = mix([
    { signal: bell(note("C5"), 0.22, voice) },
    { signal: bell(note("G5"), 0.23, voice), at: 0.12 },
  ]);
  return finish(room(out, { mix: 0.15, decay: 0.3, tail: 0.02 }), -8, 0.02);
}

/**
 * Returns two small notes a step apart, one after the other.
 *
 * @param {string} first
 * @param {string} second
 * @returns {Float32Array}
 */
function steps(first, second) {
  const shape = { attack: 0.005, decay: 0.06, release: 0.01 };
  return mix([
    { signal: tone(0.06, note(first), 0.3, shape) },
    { signal: tone(0.07, note(second), 0.3, shape), at: 0.05 },
  ]);
}

/**
 * Returns the small step down of the game pausing.
 *
 * @returns {Float32Array}
 */
function pause() {
  return finish(steps("G5", "E5"), -13);
}

/**
 * Returns the small step up of the game resuming.
 *
 * @returns {Float32Array}
 */
function resume() {
  return finish(steps("E5", "G5"), -13);
}

/**
 * Returns the soft woodblock tick of the 3-2-1.
 *
 * @returns {Float32Array}
 */
function count() {
  const seconds = 0.08;
  const shape = { attack: 0.003, decay: 0.06, release: 0.01 };
  const body = times(
    fm(seconds, note("C6"), 1, ramp(seconds, 1.2, 0, 0.01)),
    envelope(seconds, shape),
  );
  const hollow = tone(seconds, note("G6"), 0, { ...shape, decay: 0.035 });
  const click = times(
    air(0.005, 2500, 1, 12),
    envelope(0.005, { attack: 0.002, release: 0.002 }),
  );
  return finish(
    mix([
      { signal: body },
      { signal: hollow, gain: 0.35 },
      { signal: click, at: 0.001, gain: 0.3 },
    ]),
    -17,
  );
}

/**
 * Returns the soft tap of a button on a card.
 *
 * @returns {Float32Array}
 */
function button() {
  const seconds = 0.05;
  const path = glide(
    seconds,
    [
      [0, note("A5")],
      [0.03, note("E5")],
    ],
    "out",
  );
  const tap = tone(seconds, path, 0.3, {
    attack: 0.004,
    decay: 0.04,
    release: 0.008,
  });
  const touch = times(
    air(seconds, 1500, 0.9, 13),
    envelope(seconds, { attack: 0.003, decay: 0.012, release: 0.008 }),
  );
  return finish(mix([{ signal: tap }, { signal: touch, gain: 0.6 }]), -18);
}

/**
 * Every sound the game plays: when it plays and how to make it.
 *
 * @type {Readonly<Record<string, { when: string, make: () => Float32Array }>>}
 */
export const SOUNDS = {
  move: {
    when: "Plays when the player moves a clump one column left or right.",
    make: move,
  },
  step: {
    when: "Plays when the player moves a clump down one row.",
    make: step,
  },
  turn: { when: "Plays when a clump turns a quarter.", make: turn },
  squeeze: {
    when: "Plays when a turn has to squeeze the clump sideways past a wall or the pile.",
    make: squeeze,
  },
  refuse: {
    when: "Plays when a move or turn has no room, so nothing happens.",
    make: refuse,
  },
  drop: {
    when: "Plays when the player drops a clump straight onto the pile.",
    make: drop,
  },
  land: {
    when: "Plays when a clump or a falling group comes to rest on its own.",
    make: land,
  },
  pocket: {
    when: "Plays when a clump is tucked into the pocket or swapped out of it.",
    make: pocket,
  },
  "row-1": {
    when: "Plays when one row clears, faster for each later step of a chain.",
    make: rowOne,
  },
  "row-2": {
    when: "Plays when two rows clear at once, faster for each later step of a chain.",
    make: rowTwo,
  },
  "row-3": {
    when: "Plays when three rows clear at once, faster for each later step of a chain.",
    make: rowThree,
  },
  "row-4": {
    when: "Plays when four rows clear at once, faster for each later step of a chain.",
    make: rowFour,
  },
  crackle: {
    when: "Plays as static runs along a full row from one wall to the other.",
    make: crackle,
  },
  hop: {
    when: "Plays as each fuzzball of a cleared row frizzes up and hops off, 8 at a time 30 ms apart, each a little higher.",
    make: hop,
  },
  chain: {
    when: "Plays when a fall fills another row and the chain goes on.",
    make: chain,
  },
  level: { when: "Plays when the level goes up.", make: level },
  arrive: {
    when: "Plays when new shapes join the waiting crowd.",
    make: arrive,
  },
  "static-full": {
    when: "Plays when the static meter fills and a Shake is ready.",
    make: staticFull,
  },
  shake: { when: "Plays when the player shakes the board.", make: shake },
  tumble: {
    when: "Plays as each fuzzball tumbles into a hole during a Shake.",
    make: tumble,
  },
  worry: { when: "Plays when the pile comes near the rim.", make: worry },
  relief: {
    when: "Plays when the pile drops back out of danger.",
    make: relief,
  },
  over: { when: "Plays when the game is over.", make: over },
  best: {
    when: "Plays when a game ends with a new best score.",
    make: best,
  },
  start: { when: "Plays when a game starts.", make: start },
  pause: { when: "Plays when the game pauses.", make: pause },
  resume: {
    when: "Plays when the player resumes the game, before the 3-2-1.",
    make: resume,
  },
  count: {
    when: "Plays on each tick of the 3-2-1 before play resumes.",
    make: count,
  },
  button: {
    when: "Plays when the player presses a button on a card.",
    make: button,
  },
};
