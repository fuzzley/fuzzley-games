// The shapes of the instrument the design made its sounds on
// that `@fz/dev/synth` lacks, built on its signals: the design's envelope, a
// glide through several pitches, an exponential ramp, a Hann window, a
// one-pole low-pass, a tremolo, a mix as long as a time at least, the
// design's fade at a sound's ends, and the small room. Then the voices the design's recipes share, made of them: a
// note of the key, a soft tone, a bell, breathy air and a scatter of
// crackles.

import {
  SR,
  TAU,
  fade,
  filter,
  fm,
  gain,
  lfo,
  mix,
  noise,
  osc,
  pitch,
  samples,
  seeded,
  silence,
} from "@fz/dev/synth";

/** @import { Layer, Param, Signal } from "@fz/dev/synth" */

/**
 * The times of an envelope, as the design's synth draws one, each in
 * seconds.
 *
 * @typedef {object} Shape
 * @property {number} [attack] The smooth rise from silence, 5 ms unless given.
 * @property {number} [hold] The time held at full level, none unless given.
 * @property {number} [decay] The time to fall 60 dB after the hold, none unless given.
 * @property {number} [release] The fade to silence at the very end, 10 ms unless given.
 */

/**
 * How a glide moves through each stretch between two of its points: evenly,
 * or slow at both ends, slow at the start, or slow at the end.
 *
 * @typedef {"linear" | "smooth" | "in" | "out"} Ease
 */

/**
 * The room's delays, in seconds, the design's: four combs whose echoes
 * never line up.
 *
 * @type {readonly number[]}
 */
const ROOM_DELAYS = [0.0197, 0.0233, 0.0271, 0.0311];

/**
 * The room's two all-passes, each its delay in seconds and its gain, which
 * smear its echoes.
 *
 * @type {readonly (readonly [number, number])[]}
 */
const ROOM_SMEARS = [
  [0.0051, 0.5],
  [0.0017, 0.5],
];

/** Over this, in hertz, air's top is rolled off, twice, so it never hisses. */
const AIR_TOP = 3200;

/** Under this, in hertz, air's bottom is cut. */
const AIR_BOTTOM = 220;

/** Over this, in hertz, a scatter of crackles is rolled off. */
const CRACKLES_TOP = 3600;

/**
 * Returns an envelope that rises on a smooth curve, holds, decays
 * exponentially and fades to exactly zero at its end, as the design's does.
 *
 * The rise is a quarter sine squared, so it starts with no slope: an attack
 * never clicks, however short.
 *
 * @param {number} seconds
 * @param {Shape} [shape]
 * @returns {Signal}
 */
export function envelope(
  seconds,
  { attack = 0.005, hold = 0, decay = Infinity, release = 0.01 } = {},
) {
  const out = new Float64Array(samples(seconds));
  const n = out.length;
  const rate = Math.log(1000) / decay;
  const fadeFrom = n - 1 - release * SR;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let value = 1;
    if (t < attack) {
      value = Math.sin((Math.PI / 2) * (t / attack)) ** 2;
    } else if (t > attack + hold) {
      value = Math.exp(-(t - attack - hold) * rate);
    }
    if (i > fadeFrom) {
      value *=
        Math.cos((Math.PI / 2) * ((i - fadeFrom) / (n - 1 - fadeFrom))) ** 2;
    }
    out[i] = value;
  }
  out[0] = 0;
  out[n - 1] = 0;
  return out;
}

/**
 * Returns the eased progress through a stretch of a glide.
 *
 * @param {number} u The progress, from 0 to 1.
 * @param {Ease} ease
 * @returns {number}
 */
function eased(u, ease) {
  switch (ease) {
    case "smooth":
      return u * u * (3 - 2 * u);
    case "in":
      return u * u;
    case "out":
      return 1 - (1 - u) * (1 - u);
    case "linear":
      return u;
  }
}

/**
 * Returns a pitch for every sample that glides through points, moving evenly
 * in pitch, not in hertz, between two, as the design's glide does: it holds
 * the first point's before it and the last's after.
 *
 * @param {number} seconds
 * @param {readonly (readonly [number, number])[]} points Each a time in seconds and a pitch in hertz, in time order.
 * @param {Ease} [ease]
 * @returns {Signal}
 */
export function glideThrough(seconds, points, ease = "smooth") {
  const out = new Float64Array(samples(seconds));
  let segment = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    while (segment < points.length - 2 && t > (points[segment + 1]?.[0] ?? t)) {
      segment++;
    }
    const [t0, f0] = points[segment] ?? [0, 0];
    const [t1, f1] = points[Math.min(segment + 1, points.length - 1)] ?? [
      t0,
      f0,
    ];
    const u = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1;
    out[i] = f0 * (f1 / f0) ** eased(u, ease);
  }
  return out;
}

/**
 * Returns a level that moves exponentially from one value toward another,
 * covering about 63% of the way in `tau` seconds, as a bell's brightness
 * fades.
 *
 * @param {number} seconds
 * @param {number} from
 * @param {number} to
 * @param {number} tau
 * @returns {Signal}
 */
export function ramp(seconds, from, to, tau) {
  const out = new Float64Array(samples(seconds));
  for (let i = 0; i < out.length; i++) {
    out[i] = to + (from - to) * Math.exp(-i / SR / tau);
  }
  return out;
}

/**
 * Returns a Hann window: a smooth hump from zero to one and back.
 *
 * @param {number} seconds
 * @returns {Signal}
 */
export function hann(seconds) {
  const out = new Float64Array(samples(seconds));
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.sin((Math.PI * i) / Math.max(1, out.length - 1)) ** 2;
  }
  return out;
}

/**
 * Returns a signal through a one-pole low-pass, a gentle 6 dB an octave
 * over its cutoff, in hertz, where `@fz/dev/synth`'s filters fall 12.
 *
 * @param {Signal} x
 * @param {number} cutoff
 * @returns {Signal}
 */
export function onePole(x, cutoff) {
  const a = Math.exp((-TAU * cutoff) / SR);
  const out = new Float64Array(x.length);
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    y = (1 - a) * (x[i] ?? 0) + a * y;
    out[i] = y;
  }
  return out;
}

/**
 * Returns a signal whose loudness wobbles at a rate, in hertz, dipping by a
 * depth from 0 to 1 from where its wave, a cosine from a phase in turns,
 * starts at its top, as the design's tremolo does.
 *
 * @param {Signal} x
 * @param {number} rate
 * @param {number} depth
 * @param {number} [phase]
 * @returns {Signal}
 */
export function tremolo(x, rate, depth, phase = 0) {
  // A cosine is a sine a quarter turn on.
  return gain(
    x,
    lfo(1 - depth / 2, depth / 2, rate, x.length / SR, phase + 0.25),
  );
}

/**
 * Returns layers summed, each from its own start and at its own level, as
 * long as the one that ends last, and as long as a time at least.
 *
 * @param {number} seconds
 * @param {readonly (Signal | Layer)[]} layers
 * @returns {Signal}
 */
export function mixAtLeast(seconds, layers) {
  return mix([silence(seconds), ...layers]);
}

/**
 * Returns a signal faded in and out at its ends, each over a time in
 * seconds, on a quarter sine squared, as the design's instrument fades, so
 * it starts and ends at zero.
 *
 * `@fz/dev/synth`'s `fade()` falls the same way, but rises in a straight
 * line, which would change the start of every sound the design measured.
 *
 * @param {Signal} x
 * @param {number} fadeIn
 * @param {number} fadeOut
 * @returns {Signal}
 */
export function smoothFade(x, fadeIn, fadeOut) {
  const out = fade(x, 0, fadeOut);
  const lead = Math.min(out.length, samples(fadeIn));
  for (let i = 0; i < lead; i++) {
    out[i] = (out[i] ?? 0) * Math.sin((Math.PI / 2) * (i / lead)) ** 2;
  }
  return out;
}

/**
 * Returns a signal through a Schroeder all-pass, which smears it in time
 * without coloring it.
 *
 * @param {Signal} x
 * @param {number} delay In seconds.
 * @param {number} g
 * @returns {Signal}
 */
function allpass(x, delay, g) {
  const out = new Float64Array(x.length);
  const line = new Float64Array(samples(delay));
  let pos = 0;
  for (let i = 0; i < x.length; i++) {
    const delayed = line[pos] ?? 0;
    const input = (x[i] ?? 0) + g * delayed;
    out[i] = delayed - g * input;
    line[pos] = input;
    pos = (pos + 1) % line.length;
  }
  return out;
}

/**
 * The design's small room, each in its own unit.
 *
 * @typedef {object} Space
 * @property {number} [mix] How loud its reflections are under the dry signal, 0.2 unless given.
 * @property {number} [decay] The seconds its reflections take to fall 60 dB, 0.4 unless given.
 * @property {number} [tail] The seconds added for them to die away in, as long as the decay unless given.
 * @property {number} [damp] The cutoff, in hertz, of the brightness they lose on each pass, 3 kHz unless given.
 */

/**
 * Returns a signal with the design's small room's reflections added, four
 * damped combs smeared by two all-passes, lengthened by a tail for them to
 * die away in.
 *
 * @param {Signal} x
 * @param {Space} [space]
 * @returns {Signal}
 */
export function room(
  x,
  { mix: wetGain = 0.2, decay = 0.4, tail = decay, damp = 3000 } = {},
) {
  const n = x.length + samples(tail);
  /** @type {Signal} */
  let wet = new Float64Array(n);
  const a = Math.exp((-TAU * damp) / SR);
  for (const delay of ROOM_DELAYS) {
    const line = new Float64Array(samples(delay));
    const g = 10 ** ((-3 * delay) / decay);
    let pos = 0;
    let state = 0;
    for (let i = 0; i < n; i++) {
      const delayed = line[pos] ?? 0;
      state = (1 - a) * delayed + a * state;
      line[pos] = (x[i] ?? 0) + g * state;
      wet[i] = (wet[i] ?? 0) + delayed / ROOM_DELAYS.length;
      pos = (pos + 1) % line.length;
    }
  }
  for (const [delay, g] of ROOM_SMEARS) wet = allpass(wet, delay, g);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = (x[i] ?? 0) + wetGain * (wet[i] ?? 0);
  }
  return out;
}

/**
 * Returns the pitch of a note of the game's key, C major pentatonic, named
 * by its letter, C, D, E, G or A, and its octave, such as "E5", in hertz,
 * or throws for any other name, so no two of the game's tones can clash.
 *
 * @param {string} name
 * @returns {number}
 */
export function keyNote(name) {
  if (!/^[CDEGA]-?\d$/.test(name)) {
    throw new RangeError(`"${name}" is no note of C major pentatonic.`);
  }
  return pitch(name);
}

/**
 * Returns a soft tone: a sine with a touch of its harmonics, its phase bent
 * by its own pitch, shaped by an envelope.
 *
 * @param {number} seconds
 * @param {Param} freq In hertz.
 * @param {number} warmth How far its phase is bent, in radians: 0 for a pure sine, 1 for a round, full tone.
 * @param {Shape} shape
 * @returns {Signal}
 */
export function tone(seconds, freq, warmth, shape) {
  return gain(fm(freq, 1, warmth, seconds), envelope(seconds, shape));
}

/**
 * How a bell's note is struck.
 *
 * @typedef {object} Strike
 * @property {number} [bright] How far its phase is bent as it is struck, in radians, 1.3 unless given; it fades fast to a little.
 * @property {number} [ring] The seconds it takes to fall 60 dB, as long as the note unless given.
 * @property {number} [attack] The seconds its rise takes, 5 ms unless given.
 * @property {number} [strike] How loud its faint ping two octaves up is, 0.05 unless given.
 */

/**
 * Returns a soft bell's note: a body whose brightness fades fast, its
 * octave, a twin a little out of tune that makes it shimmer, and a faint
 * ping two octaves up.
 *
 * @param {number} freq In hertz.
 * @param {number} seconds
 * @param {Strike} [strike]
 * @returns {Signal}
 */
export function bell(
  freq,
  seconds,
  { bright = 1.3, ring = seconds, attack = 0.005, strike = 0.05 } = {},
) {
  const body = gain(
    fm(freq, 1, ramp(seconds, bright, 0.12, 0.06), seconds),
    envelope(seconds, { attack, decay: ring }),
  );
  const octave = gain(
    osc("sine", freq * 2, seconds),
    envelope(seconds, { attack, decay: ring * 0.4 }),
  );
  const twin = gain(
    osc("sine", freq * 1.0017, seconds, { phase: 0.25 }),
    envelope(seconds, { attack: attack * 3, decay: ring * 1.2 }),
  );
  const ping = gain(
    osc("sine", freq * 4, seconds),
    envelope(seconds, { attack, decay: 0.05 }),
  );
  return mix([
    body,
    { x: octave, gain: 0.3 },
    { x: twin, gain: 0.25 },
    { x: ping, gain: strike },
  ]);
}

/**
 * Returns breathy noise from a seed, band-passed about a center that may
 * move, in hertz, its top rolled off steeply so it never hisses on a
 * phone's speaker, and its bottom cut.
 *
 * @param {number} seconds
 * @param {Param} center
 * @param {number} q How narrow its band is.
 * @param {number} seed
 * @returns {Signal}
 */
export function air(seconds, center, q, seed) {
  const band = filter(noise("white", seconds, seed), "bp", center, q);
  const dull = filter(filter(band, "lp", AIR_TOP), "lp", AIR_TOP);
  return filter(dull, "hp", AIR_BOTTOM);
}

/**
 * Returns one crackle: a few cycles of a sine at a pitch, in hertz, from a
 * phase, in turns, under a Hann window.
 *
 * @param {number} seconds
 * @param {number} freq
 * @param {number} phase
 * @returns {Signal}
 */
function grain(seconds, freq, phase) {
  return gain(osc("sine", freq, seconds, { phase }), hann(seconds));
}

/**
 * Returns a scatter of crackles from a seed, in clusters spread evenly over
 * a time, whose pitch climbs from one band to another, rolled off over
 * 3.6 kHz.
 *
 * @param {number} seconds
 * @param {number} clusters
 * @param {readonly [number, number]} band The pitches the clusters center on at the start and at the end, in hertz.
 * @param {number} seed
 * @returns {Signal}
 */
export function crackles(seconds, clusters, [from, to], seed) {
  const random = seeded(seed);
  /** @type {Layer[]} */
  const layers = [];
  const spacing = seconds / clusters;
  for (let cluster = 0; cluster < clusters; cluster++) {
    const center = from * (to / from) ** (cluster / Math.max(1, clusters - 1));
    const count = 2 + Math.floor(random() * 3);
    for (let k = 0; k < count; k++) {
      const length = 0.0016 + random() * 0.0018;
      layers.push({
        x: grain(length, center * (0.8 + 0.4 * random()), random()),
        at: cluster * spacing + random() * spacing * 0.8,
        gain: (0.45 + 0.55 * random()) * (k === 0 ? 1 : 0.6),
      });
    }
  }
  return filter(mixAtLeast(seconds, layers), "lp", CRACKLES_TOP);
}
