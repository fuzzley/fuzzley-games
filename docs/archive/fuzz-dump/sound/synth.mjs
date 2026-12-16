/**
 * The instrument the game's sounds are made on: oscillators, noise,
 * envelopes, filters, a mixer, a limiter and a small room, all filling
 * mono `Float32Array`s at {@link RATE}. It uses nothing but the language, so
 * it runs the same in Node and in a browser page.
 */

/** Samples per second of every buffer made here. */
export const RATE = 44100;

const TAU = 2 * Math.PI;

/**
 * @typedef {object} Layer one signal placed in a mix
 * @property {Float32Array} signal
 * @property {number} [at] the start, in seconds
 * @property {number} [gain]
 */

/**
 * @typedef {object} Shape the times of an envelope, in seconds
 * @property {number} [attack] the smooth rise from silence
 * @property {number} [hold] the time held at full level
 * @property {number} [decay] the time to fall by 60 dB after the hold
 * @property {number} [release] the fade to silence at the very end
 */

/**
 * Returns the number of samples in a span of time, at least one.
 *
 * @param {number} seconds
 * @returns {number}
 */
export function samples(seconds) {
  return Math.max(1, Math.round(seconds * RATE));
}

/**
 * Returns a silent buffer a span of time long.
 *
 * @param {number} seconds
 * @returns {Float32Array}
 */
export function silence(seconds) {
  return new Float32Array(samples(seconds));
}

/**
 * Returns the linear gain of a level in decibels.
 *
 * @param {number} db
 * @returns {number}
 */
export function fromDb(db) {
  return 10 ** (db / 20);
}

/**
 * Returns the level in decibels of a linear gain.
 *
 * @param {number} gain
 * @returns {number}
 */
export function toDb(gain) {
  return 20 * Math.log10(Math.max(gain, 1e-12));
}

/**
 * Returns the value a number-or-signal parameter has at one sample.
 *
 * @param {number | Float32Array} value
 * @param {number} i
 * @returns {number}
 */
function at(value, i) {
  if (typeof value === "number") {
    return value;
  }
  return value[Math.min(i, value.length - 1)];
}

/**
 * Returns a seeded generator of numbers in [0, 1), so a seed always gives
 * the same sequence.
 *
 * @param {number} seed
 * @returns {() => number}
 */
export function rng(seed) {
  let state = seed >>> 0 || 1;
  /**
   * Returns the next number in the sequence.
   *
   * @returns {number}
   */
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns a control signal that falls (or rises) exponentially from one
 * value toward another.
 *
 * @param {number} seconds
 * @param {number} from
 * @param {number} to
 * @param {number} tau time in seconds to cover about 63% of the way
 * @returns {Float32Array}
 */
export function ramp(seconds, from, to, tau) {
  const out = new Float32Array(samples(seconds));
  for (let i = 0; i < out.length; i++) {
    out[i] = to + (from - to) * Math.exp(-i / RATE / tau);
  }
  return out;
}

/**
 * Returns the eased progress through one segment of a path.
 *
 * @param {number} u progress from 0 to 1
 * @param {"linear" | "smooth" | "in" | "out"} ease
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
    default:
      return u;
  }
}

/**
 * Returns a frequency for every sample that glides through points, moving
 * evenly in pitch (not in hertz) between them.
 *
 * @param {number} seconds
 * @param {Array<[number, number]>} points pairs of time in seconds and
 *   frequency in hertz, in time order
 * @param {"linear" | "smooth" | "in" | "out"} [ease]
 * @returns {Float32Array}
 */
export function glide(seconds, points, ease = "smooth") {
  const out = new Float32Array(samples(seconds));
  let segment = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    while (segment < points.length - 2 && t > points[segment + 1][0]) {
      segment++;
    }
    const [t0, f0] = points[segment];
    const [t1, f1] = points[Math.min(segment + 1, points.length - 1)];
    const u = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1;
    out[i] = f0 * (f1 / f0) ** eased(u, ease);
  }
  return out;
}

/**
 * Returns a sine wave whose frequency may change from sample to sample.
 *
 * @param {number} seconds
 * @param {number | Float32Array} freq in hertz
 * @param {number} [phase] starting phase in turns
 * @returns {Float32Array}
 */
export function sine(seconds, freq, phase = 0) {
  const out = new Float32Array(samples(seconds));
  let turns = phase;
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.sin(TAU * turns);
    turns += at(freq, i) / RATE;
    turns -= Math.floor(turns);
  }
  return out;
}

/**
 * Returns a two-operator FM tone, a sine carrier whose phase a sine
 * modulator bends, which with a whole-number ratio gives only harmonics.
 *
 * @param {number} seconds
 * @param {number | Float32Array} freq carrier frequency in hertz
 * @param {number} ratio modulator frequency over carrier frequency
 * @param {number | Float32Array} index peak phase bend in radians
 * @returns {Float32Array}
 */
export function fm(seconds, freq, ratio, index) {
  const out = new Float32Array(samples(seconds));
  let carrier = 0;
  let modulator = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.sin(TAU * carrier + at(index, i) * Math.sin(TAU * modulator));
    const f = at(freq, i);
    carrier += f / RATE;
    modulator += (f * ratio) / RATE;
    carrier -= Math.floor(carrier);
    modulator -= Math.floor(modulator);
  }
  return out;
}

/**
 * Returns white noise in [-1, 1) from a seeded generator.
 *
 * @param {number} seconds
 * @param {number} seed
 * @returns {Float32Array}
 */
export function noise(seconds, seed) {
  const random = rng(seed);
  const out = new Float32Array(samples(seconds));
  for (let i = 0; i < out.length; i++) {
    out[i] = 2 * random() - 1;
  }
  return out;
}

/**
 * Returns an amplitude envelope that rises on a smooth curve, holds, decays
 * exponentially and fades to exactly zero at its end.
 *
 * The rise is a quarter sine squared, so it starts with zero slope: an
 * attack never clicks, however short.
 *
 * @param {number} seconds
 * @param {Shape} [shape]
 * @returns {Float32Array}
 */
export function envelope(
  seconds,
  { attack = 0.005, hold = 0, decay = Infinity, release = 0.01 } = {},
) {
  const out = new Float32Array(samples(seconds));
  const n = out.length;
  const rate = Math.log(1000) / decay;
  const fadeFrom = n - 1 - release * RATE;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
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
 * Wobbles a signal's loudness in place at a rate, dipping by a depth from 0
 * to 1, and returns it.
 *
 * @param {Float32Array} x
 * @param {number} rate in hertz
 * @param {number} depth
 * @param {number} [phase] in turns
 * @returns {Float32Array}
 */
export function tremolo(x, rate, depth, phase = 0) {
  for (let i = 0; i < x.length; i++) {
    const wave = 0.5 + 0.5 * Math.cos(TAU * ((rate * i) / RATE + phase));
    x[i] *= 1 - depth * (1 - wave);
  }
  return x;
}

/**
 * Returns a Hann window, a smooth hump from zero to one and back.
 *
 * @param {number} seconds
 * @returns {Float32Array}
 */
export function hann(seconds) {
  const out = new Float32Array(samples(seconds));
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.sin((Math.PI * i) / Math.max(1, out.length - 1)) ** 2;
  }
  return out;
}

/**
 * Multiplies a signal in place by a constant or by another signal, sample
 * by sample, and returns it.
 *
 * @param {Float32Array} x
 * @param {number | Float32Array} by
 * @returns {Float32Array}
 */
export function times(x, by) {
  for (let i = 0; i < x.length; i++) {
    x[i] *= typeof by === "number" ? by : (by[i] ?? 0);
  }
  return x;
}

/**
 * Filters a signal in place with a one-pole low-pass, a gentle 6 dB per
 * octave slope, and returns it.
 *
 * @param {Float32Array} x
 * @param {number} cutoff in hertz
 * @returns {Float32Array}
 */
export function lowpass(x, cutoff) {
  const a = Math.exp((-TAU * cutoff) / RATE);
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    y = (1 - a) * x[i] + a * y;
    x[i] = y;
  }
  return x;
}

/**
 * Filters a signal in place with a one-pole high-pass and returns it.
 *
 * @param {Float32Array} x
 * @param {number} cutoff in hertz
 * @returns {Float32Array}
 */
export function highpass(x, cutoff) {
  const a = Math.exp((-TAU * cutoff) / RATE);
  let low = 0;
  for (let i = 0; i < x.length; i++) {
    low = (1 - a) * x[i] + a * low;
    x[i] -= low;
  }
  return x;
}

/**
 * Writes the normalized coefficients of a biquad into an array, after the
 * Audio EQ Cookbook.
 *
 * @param {Float64Array} c receives b0, b1, b2, a1, a2
 * @param {"lowpass" | "highpass" | "bandpass"} type
 * @param {number} freq
 * @param {number} q
 * @returns {void}
 */
function coefficients(c, type, freq, q) {
  const w = (TAU * Math.min(Math.max(freq, 10), RATE * 0.45)) / RATE;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  if (type === "lowpass") {
    c[0] = (1 - cos) / 2;
    c[1] = 1 - cos;
    c[2] = (1 - cos) / 2;
  } else if (type === "highpass") {
    c[0] = (1 + cos) / 2;
    c[1] = -(1 + cos);
    c[2] = (1 + cos) / 2;
  } else {
    c[0] = alpha;
    c[1] = 0;
    c[2] = -alpha;
  }
  c[3] = -2 * cos;
  c[4] = 1 - alpha;
  for (let k = 0; k < 5; k++) {
    c[k] /= a0;
  }
}

/**
 * Filters a signal in place with a biquad, a 12 dB per octave low-pass or
 * high-pass or a band-pass with 0 dB at its center, whose frequency may
 * change from sample to sample, and returns it.
 *
 * @param {Float32Array} x
 * @param {"lowpass" | "highpass" | "bandpass"} type
 * @param {number | Float32Array} freq in hertz
 * @param {number} [q]
 * @returns {Float32Array}
 */
export function biquad(x, type, freq, q = Math.SQRT1_2) {
  const c = new Float64Array(5);
  coefficients(c, type, at(freq, 0), q);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    if (typeof freq !== "number") {
      coefficients(c, type, at(freq, i), q);
    }
    const y = c[0] * x[i] + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}

/**
 * Returns the sum of layers, each placed at a time and scaled by a gain,
 * in a buffer long enough for all of them.
 *
 * @param {Layer[]} layers
 * @param {number} [seconds] the shortest the result may be
 * @returns {Float32Array}
 */
export function mix(layers, seconds = 0) {
  let n = samples(seconds);
  for (const layer of layers) {
    n = Math.max(n, Math.round((layer.at ?? 0) * RATE) + layer.signal.length);
  }
  const out = new Float32Array(n);
  for (const { signal, at: start = 0, gain = 1 } of layers) {
    const offset = Math.round(start * RATE);
    for (let i = 0; i < signal.length; i++) {
      out[offset + i] += gain * signal[i];
    }
  }
  return out;
}

/**
 * Returns the largest absolute sample of a signal.
 *
 * @param {Float32Array} x
 * @returns {number}
 */
export function peak(x) {
  let top = 0;
  for (let i = 0; i < x.length; i++) {
    top = Math.max(top, Math.abs(x[i]));
  }
  return top;
}

/**
 * Scales a signal in place so its peak sits at a level in dBFS, and returns
 * it.
 *
 * @param {Float32Array} x
 * @param {number} db
 * @returns {Float32Array}
 */
export function normalize(x, db) {
  const top = peak(x);
  return top > 0 ? times(x, fromDb(db) / top) : x;
}

/**
 * Holds a signal's peaks in place under a ceiling with a gentle look-ahead
 * limiter, which turns loud moments down smoothly instead of clipping them,
 * and returns it.
 *
 * @param {Float32Array} x
 * @param {number} [ceilingDb]
 * @param {number} [lookahead] in seconds
 * @param {number} [release] in seconds
 * @returns {Float32Array}
 */
export function limit(x, ceilingDb = -1, lookahead = 0.004, release = 0.12) {
  const ceiling = fromDb(ceilingDb);
  const need = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    need[i] = Math.min(1, ceiling / Math.max(Math.abs(x[i]), 1e-12));
  }
  const down = 1 / samples(lookahead);
  for (let i = x.length - 2; i >= 0; i--) {
    need[i] = Math.min(need[i], need[i + 1] + down);
  }
  const up = 1 / samples(release);
  let gain = 1;
  for (let i = 0; i < x.length; i++) {
    gain = Math.min(need[i], gain + up);
    x[i] *= gain;
  }
  return x;
}

/**
 * Fades a signal's ends in place on short smooth curves, so it starts and
 * ends at exactly zero, and returns it.
 *
 * @param {Float32Array} x
 * @param {number} [fadeIn] in seconds
 * @param {number} [fadeOut] in seconds
 * @returns {Float32Array}
 */
export function fade(x, fadeIn = 0.001, fadeOut = 0.003) {
  const n = x.length;
  const lead = Math.min(n, samples(fadeIn));
  const tail = Math.min(n, samples(fadeOut));
  for (let i = 0; i < lead; i++) {
    x[i] *= Math.sin((Math.PI / 2) * (i / lead)) ** 2;
  }
  for (let i = 0; i < tail; i++) {
    x[n - 1 - i] *= Math.sin((Math.PI / 2) * (i / tail)) ** 2;
  }
  return x;
}

/**
 * Runs a signal in place through a Schroeder all-pass, which smears it in
 * time without coloring it, and returns it.
 *
 * @param {Float32Array} x
 * @param {number} delay in seconds
 * @param {number} g
 * @returns {Float32Array}
 */
function allpass(x, delay, g) {
  const line = new Float32Array(samples(delay));
  let pos = 0;
  for (let i = 0; i < x.length; i++) {
    const delayed = line[pos];
    const input = x[i] + g * delayed;
    x[i] = delayed - g * input;
    line[pos] = input;
    pos = (pos + 1) % line.length;
  }
  return x;
}

/**
 * Returns a signal with a small room's reflections added, lengthened by a
 * tail for them to die away in.
 *
 * @param {Float32Array} x
 * @param {{ mix?: number, decay?: number, tail?: number, damp?: number }} [space]
 *   `decay` is the time in seconds for the reflections to fall by 60 dB,
 *   and `damp` the cutoff in hertz of the brightness lost on each pass
 * @returns {Float32Array}
 */
export function room(
  x,
  { mix: wetGain = 0.2, decay = 0.4, tail = decay, damp = 3000 } = {},
) {
  const n = x.length + samples(tail);
  const wet = new Float32Array(n);
  const delays = [0.0197, 0.0233, 0.0271, 0.0311];
  const a = Math.exp((-TAU * damp) / RATE);
  for (const delay of delays) {
    const line = new Float32Array(samples(delay));
    const g = 10 ** ((-3 * delay) / decay);
    let pos = 0;
    let state = 0;
    for (let i = 0; i < n; i++) {
      const delayed = line[pos];
      state = (1 - a) * delayed + a * state;
      line[pos] = (i < x.length ? x[i] : 0) + g * state;
      wet[i] += delayed / delays.length;
      pos = (pos + 1) % line.length;
    }
  }
  allpass(wet, 0.0051, 0.5);
  allpass(wet, 0.0017, 0.5);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = (i < x.length ? x[i] : 0) + wetGain * wet[i];
  }
  return out;
}

/**
 * Returns a signal played back at a rate, which raises its pitch and
 * shortens it by the same factor, read between samples on a cubic curve.
 *
 * @param {Float32Array} x
 * @param {number} rate 1 for unchanged, 2 for an octave up
 * @returns {Float32Array}
 */
export function resample(x, rate) {
  const n = Math.max(1, Math.floor((x.length - 1) / rate) + 1);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const pos = i * rate;
    const k = Math.floor(pos);
    const f = pos - k;
    const xm1 = x[k - 1] ?? 0;
    const x0 = x[k] ?? 0;
    const x1 = x[k + 1] ?? 0;
    const x2 = x[k + 2] ?? 0;
    const c1 = 0.5 * (x1 - xm1);
    const c2 = xm1 - 2.5 * x0 + 2 * x1 - 0.5 * x2;
    const c3 = 0.5 * (x2 - xm1) + 1.5 * (x0 - x1);
    out[i] = ((c3 * f + c2) * f + c1) * f + x0;
  }
  return out;
}
