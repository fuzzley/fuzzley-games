/**
 * The instrument behind the sounds of Liana's House of Loom: oscillators,
 * seeded noise, envelopes, filters, a bell voice and a small room, all on mono
 * `Float32Array` buffers.
 */

/**
 * A value that is fixed, or that follows the seconds since a sound began.
 *
 * @typedef {number | ((seconds: number) => number)} Curve
 */

/**
 * One sine partial of a bell voice.
 *
 * @typedef {object} Partial
 * @property {number} ratio The partial's frequency as a multiple of the note's.
 * @property {number} gain
 * @property {number} decay Seconds for the partial to fall by 60 dB.
 */

/**
 * An oscillator's shape; the square is a soft one.
 *
 * @typedef {"sine" | "triangle" | "square"} Wave
 */

/**
 * The side of its cutoff that a filter lets through.
 *
 * @typedef {"low" | "high" | "band"} Pass
 */

/** The sample rate every function uses when it is given none. */
export const RATE = 44100;

const TAU = 2 * Math.PI;
const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SIXTY_DB = Math.log(1000);
const FALL = 4;
const SQUARE_DRIVE = 2.5;
const COMB_SECONDS = [0.0097, 0.0119, 0.0137, 0.0161, 0.0187, 0.0211];
const ALLPASS_SECONDS = [0.0061, 0.0037, 0.0013];
const ALLPASS_GAIN = 0.6;
const SWEEP_STEP = 8;

/**
 * Returns a note's frequency in hertz, in equal temperament with A4 at 440.
 *
 * @param {string} name A letter, an optional `#` or `b`, and an octave, as in
 *   `C5`.
 * @returns {number}
 */
export function noteHz(name) {
  const match = /^([A-G])([#b]?)(-?\d+)$/.exec(name);
  if (!match) {
    throw new Error(`Unknown note: ${name}`);
  }
  const accidental = match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0;
  const fromA4 =
    SEMITONES[match[1]] + accidental + 12 * (Number(match[3]) - 4) - 9;
  return 440 * 2 ** (fromA4 / 12);
}

/**
 * Converts an amplitude to decibels relative to full scale.
 *
 * @param {number} amplitude
 * @returns {number}
 */
export function decibels(amplitude) {
  return 20 * Math.log10(Math.max(amplitude, 1e-9));
}

/**
 * Converts decibels relative to full scale to an amplitude.
 *
 * @param {number} db
 * @returns {number}
 */
export function amplitude(db) {
  return 10 ** (db / 20);
}

/**
 * Creates a seeded generator of numbers from 0 up to 1, so that noise is the
 * same on every render.
 *
 * @param {number} seed
 * @returns {() => number}
 */
export function createRandom(seed) {
  let state = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x5bd1e995) >>> 0 || 1;
  /**
   * Steps the xorshift state and returns the next number.
   *
   * @returns {number}
   */
  function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  for (let i = 0; i < 8; i++) {
    next();
  }
  return next;
}

/**
 * Reads a curve at a time.
 *
 * @param {Curve} curve
 * @param {number} seconds
 * @returns {number}
 */
function valueAt(curve, seconds) {
  return typeof curve === "number" ? curve : curve(seconds);
}

/**
 * Builds a curve through points, moving between them by equal ratios in equal
 * times, as a pitch does, and holding the last value.
 *
 * @param {Array<[number, number]>} points Pairs of seconds and a positive
 *   value, in time order.
 * @returns {(seconds: number) => number}
 */
export function path(points) {
  /**
   * Reads the path at a time.
   *
   * @param {number} seconds
   * @returns {number}
   */
  function read(seconds) {
    if (seconds <= points[0][0]) {
      return points[0][1];
    }
    for (let i = 1; i < points.length; i++) {
      const [end, to] = points[i];
      if (seconds < end) {
        const [start, from] = points[i - 1];
        return from * (to / from) ** ((seconds - start) / (end - start));
      }
    }
    return points[points.length - 1][1];
  }
  return read;
}

/**
 * Builds a curve that glides from one value to another and then holds.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} seconds How long the glide takes.
 * @returns {(seconds: number) => number}
 */
export function glide(from, to, seconds) {
  return path([
    [0, from],
    [seconds, to],
  ]);
}

/**
 * Builds a curve that wobbles around another like a spring coming to rest.
 *
 * @param {Curve} center
 * @param {number} depth The first swing, as a share of the center.
 * @param {number} speed Swings a second.
 * @param {number} settle Seconds for the swing to fall to about a third.
 * @returns {(seconds: number) => number}
 */
export function wobble(center, depth, speed, settle) {
  /**
   * Reads the wobble at a time.
   *
   * @param {number} seconds
   * @returns {number}
   */
  function read(seconds) {
    const swing = depth * Math.exp(-seconds / settle);
    return (
      valueAt(center, seconds) * (1 + swing * Math.sin(TAU * speed * seconds))
    );
  }
  return read;
}

/**
 * Creates a silent buffer.
 *
 * @param {number} seconds
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function silence(seconds, rate = RATE) {
  return new Float32Array(Math.round(seconds * rate));
}

/**
 * Returns a triangle wave's value at a phase.
 *
 * @param {number} phase
 * @returns {number}
 */
function triangle(phase) {
  return (2 / Math.PI) * Math.asin(Math.sin(phase));
}

/**
 * Returns a soft square wave's value at a phase: a sine pressed toward flat
 * tops, so its harmonics fall away quickly.
 *
 * @param {number} phase
 * @returns {number}
 */
function square(phase) {
  return Math.tanh(SQUARE_DRIVE * Math.sin(phase)) / Math.tanh(SQUARE_DRIVE);
}

const WAVES = { sine: Math.sin, triangle, square };

/**
 * Renders an oscillator at full scale, starting at a zero crossing.
 *
 * @param {Wave} wave
 * @param {Curve} freq
 * @param {number} seconds
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function oscillator(wave, freq, seconds, rate = RATE) {
  const out = silence(seconds, rate);
  const read = WAVES[wave];
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] = read(phase);
    phase += (TAU * valueAt(freq, i / rate)) / rate;
    if (phase > TAU) {
      phase -= TAU;
    }
  }
  return out;
}

/**
 * Renders white noise between -1 and 1.
 *
 * @param {number} seconds
 * @param {() => number} random
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function whiteNoise(seconds, random, rate = RATE) {
  const out = silence(seconds, rate);
  for (let i = 0; i < out.length; i++) {
    out[i] = 2 * random() - 1;
  }
  return out;
}

/**
 * Renders pink-ish noise with a peak of 1, as a sum of white noises smoothed
 * two octaves apart, each weighted to fall about 3 dB an octave.
 *
 * @param {number} seconds
 * @param {() => number} random
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function pinkNoise(seconds, random, rate = RATE) {
  const out = silence(seconds, rate);
  for (let cutoff = 40; cutoff < rate / 4; cutoff *= 4) {
    const white = whiteNoise(seconds, random, rate);
    const smooth = onePole(white, "low", cutoff, rate);
    mixInto(out, smooth, 0, Math.sqrt(40 / cutoff), rate);
  }
  return normalize(out);
}

/**
 * Renders an envelope: a raised-cosine attack, a curved decay to a sustain
 * level, and a raised-cosine release that ends at zero.
 *
 * @param {number} seconds The whole envelope's length, release included.
 * @param {number} attack
 * @param {number} decay
 * @param {number} sustain A level from 0 to 1.
 * @param {number} release
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function adsr(seconds, attack, decay, sustain, release, rate = RATE) {
  const out = silence(seconds, rate);
  const floor = Math.exp(-FALL);
  for (let i = 0; i < out.length; i++) {
    const time = i / rate;
    let level = sustain;
    if (time < attack) {
      level = 0.5 - 0.5 * Math.cos((Math.PI * time) / attack);
    } else if (time < attack + decay) {
      const fall = Math.exp((-FALL * (time - attack)) / decay);
      level = sustain + ((1 - sustain) * (fall - floor)) / (1 - floor);
    }
    const left = (out.length - 1 - i) / rate;
    if (left < release) {
      level *= 0.5 - 0.5 * Math.cos((Math.PI * left) / release);
    }
    out[i] = level;
  }
  return out;
}

/**
 * Renders an envelope that moves in a straight line from one level to another.
 *
 * @param {number} seconds
 * @param {number} from
 * @param {number} to
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function ramp(seconds, from, to, rate = RATE) {
  const out = silence(seconds, rate);
  for (let i = 0; i < out.length; i++) {
    out[i] = from + ((to - from) * i) / Math.max(1, out.length - 1);
  }
  return out;
}

/**
 * Multiplies a buffer by an envelope, sample by sample.
 *
 * @param {Float32Array} buffer
 * @param {Float32Array} envelope Read as zero past its end.
 * @returns {Float32Array}
 */
export function shape(buffer, envelope) {
  const out = new Float32Array(buffer.length);
  const length = Math.min(buffer.length, envelope.length);
  for (let i = 0; i < length; i++) {
    out[i] = buffer[i] * envelope[i];
  }
  return out;
}

/**
 * Pulses a buffer's loudness with a sine.
 *
 * @param {Float32Array} buffer
 * @param {number} depth How far each pulse dips, from 0 to 1.
 * @param {number} speed Pulses a second.
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function tremolo(buffer, depth, speed, rate = RATE) {
  const out = new Float32Array(buffer.length);
  for (let i = 0; i < buffer.length; i++) {
    const dip = 0.5 - 0.5 * Math.cos((TAU * speed * i) / rate);
    out[i] = buffer[i] * (1 - depth * dip);
  }
  return out;
}

/**
 * Filters a buffer through one pole, 6 dB an octave.
 *
 * @param {Float32Array} buffer
 * @param {"low" | "high"} pass
 * @param {Curve} cutoff
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function onePole(buffer, pass, cutoff, rate = RATE) {
  const out = new Float32Array(buffer.length);
  let low = 0;
  let step = 0;
  for (let i = 0; i < buffer.length; i++) {
    if (i % SWEEP_STEP === 0) {
      step = 1 - Math.exp((-TAU * valueAt(cutoff, i / rate)) / rate);
    }
    low += step * (buffer[i] - low);
    out[i] = pass === "low" ? low : buffer[i] - low;
  }
  return out;
}

/**
 * Filters a buffer through a two-pole biquad, 12 dB an octave, whose cutoff
 * may sweep.
 *
 * @param {Float32Array} buffer
 * @param {Pass} pass A band pass peaks at unity gain.
 * @param {Curve} cutoff
 * @param {number} q Resonance; about 0.7 is flat for a low or high pass.
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function biquad(buffer, pass, cutoff, q, rate = RATE) {
  const out = new Float32Array(buffer.length);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let a1 = 0;
  let a2 = 0;
  let first = 0;
  let second = 0;
  for (let i = 0; i < buffer.length; i++) {
    if (i % SWEEP_STEP === 0) {
      const hz = Math.min(valueAt(cutoff, i / rate), 0.45 * rate);
      const cos = Math.cos((TAU * hz) / rate);
      const alpha = Math.sin((TAU * hz) / rate) / (2 * q);
      const norm = 1 / (1 + alpha);
      if (pass === "low") {
        b1 = (1 - cos) * norm;
        b0 = b1 / 2;
        b2 = b0;
      } else if (pass === "high") {
        b1 = -(1 + cos) * norm;
        b0 = -b1 / 2;
        b2 = b0;
      } else {
        b0 = alpha * norm;
        b1 = 0;
        b2 = -b0;
      }
      a1 = -2 * cos * norm;
      a2 = (1 - alpha) * norm;
    }
    const input = buffer[i];
    const output = b0 * input + first;
    first = b1 * input - a1 * output + second;
    second = b2 * input - a2 * output;
    out[i] = output;
  }
  return out;
}

/**
 * Renders a bell or tine note: sine partials that start together and each die
 * away at their own pace.
 *
 * @param {number} freq
 * @param {number} seconds
 * @param {Partial[]} partials Partials above 0.45 of the rate are left out.
 * @param {number} [attack]
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function bell(freq, seconds, partials, attack = 0.004, rate = RATE) {
  const out = silence(seconds, rate);
  for (const partial of partials) {
    const hz = freq * partial.ratio;
    if (hz > 0.45 * rate) {
      continue;
    }
    for (let i = 0; i < out.length; i++) {
      const time = i / rate;
      const ring = Math.exp((-SIXTY_DB * time) / partial.decay);
      out[i] += partial.gain * ring * Math.sin(TAU * hz * time);
    }
  }
  return fade(out, attack, Math.min(0.005, seconds / 2), rate);
}

/**
 * Runs a buffer through a feedback comb whose echoes are dulled a little on
 * each pass.
 *
 * @param {Float32Array} buffer
 * @param {number} delay Seconds between echoes.
 * @param {number} decay Seconds for the echoes to fall by 60 dB.
 * @param {number} damping The cutoff, in hertz, that dulls each echo.
 * @param {number} rate
 * @returns {Float32Array}
 */
function comb(buffer, delay, decay, damping, rate) {
  const out = new Float32Array(buffer.length);
  const line = new Float32Array(Math.max(1, Math.round(delay * rate)));
  const feedback = 10 ** ((-3 * delay) / decay);
  const step = 1 - Math.exp((-TAU * damping) / rate);
  let dulled = 0;
  let index = 0;
  for (let i = 0; i < buffer.length; i++) {
    const echo = line[index];
    dulled += step * (echo - dulled);
    line[index] = buffer[i] + feedback * dulled;
    out[i] = echo;
    index = (index + 1) % line.length;
  }
  return out;
}

/**
 * Runs a buffer through an allpass delay, which smears its echoes without
 * coloring them.
 *
 * @param {Float32Array} buffer
 * @param {number} delay
 * @param {number} rate
 * @returns {Float32Array}
 */
function allpass(buffer, delay, rate) {
  const out = new Float32Array(buffer.length);
  const line = new Float32Array(Math.max(1, Math.round(delay * rate)));
  let index = 0;
  for (let i = 0; i < buffer.length; i++) {
    const output = line[index] - ALLPASS_GAIN * buffer[i];
    line[index] = buffer[i] + ALLPASS_GAIN * output;
    out[i] = output;
    index = (index + 1) % line.length;
  }
  return out;
}

/**
 * Places a buffer in a small room: three allpass delays feeding six damped
 * combs, mixed under the dry sound.
 *
 * @param {Float32Array} buffer
 * @param {number} mix The room's level beside the dry sound's 1.
 * @param {number} decay Seconds for the room to fall by 60 dB; the result is
 *   this much longer than the buffer.
 * @param {number} damping The cutoff, in hertz, that dulls the room.
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function room(buffer, mix, decay, damping, rate = RATE) {
  const dry = resize(buffer, buffer.length / rate + decay, rate);
  let smeared = dry;
  for (const delay of ALLPASS_SECONDS) {
    smeared = allpass(smeared, delay, rate);
  }
  const out = Float32Array.from(dry);
  for (const delay of COMB_SECONDS) {
    const echoes = comb(smeared, delay, decay, damping, rate);
    mixInto(out, echoes, 0, mix / COMB_SECONDS.length, rate);
  }
  return out;
}

/**
 * Adds one buffer into another at an offset, dropping what falls past the end.
 *
 * @param {Float32Array} target Changed in place.
 * @param {Float32Array} source
 * @param {number} [offset] Seconds into the target.
 * @param {number} [amount] The source's gain.
 * @param {number} [rate]
 * @returns {Float32Array} The target.
 */
export function mixInto(target, source, offset = 0, amount = 1, rate = RATE) {
  const start = Math.round(offset * rate);
  const length = Math.min(source.length, target.length - start);
  for (let i = Math.max(0, -start); i < length; i++) {
    target[start + i] += amount * source[i];
  }
  return target;
}

/**
 * Scales a buffer.
 *
 * @param {Float32Array} buffer
 * @param {number} amount
 * @returns {Float32Array}
 */
export function gain(buffer, amount) {
  const out = new Float32Array(buffer.length);
  for (let i = 0; i < buffer.length; i++) {
    out[i] = buffer[i] * amount;
  }
  return out;
}

/**
 * Fades a buffer in from zero and out to zero along raised cosines.
 *
 * @param {Float32Array} buffer
 * @param {number} fadeIn
 * @param {number} fadeOut
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function fade(buffer, fadeIn, fadeOut, rate = RATE) {
  const out = Float32Array.from(buffer);
  const last = out.length - 1;
  const head = Math.min(Math.round(fadeIn * rate), last);
  const tail = Math.min(Math.round(fadeOut * rate), last);
  for (let i = 0; i < head; i++) {
    out[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / head);
  }
  for (let i = 0; i < tail; i++) {
    out[last - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / tail);
  }
  return out;
}

/**
 * Cuts a buffer to a length, or pads it with silence.
 *
 * @param {Float32Array} buffer
 * @param {number} seconds
 * @param {number} [rate]
 * @returns {Float32Array}
 */
export function resize(buffer, seconds, rate = RATE) {
  const out = silence(seconds, rate);
  out.set(buffer.subarray(0, out.length));
  return out;
}

/**
 * Plays a buffer faster or slower, which moves its pitch and its length
 * together, as a player's playback rate does.
 *
 * @param {Float32Array} buffer
 * @param {number} ratio 2 is an octave up at half the length.
 * @returns {Float32Array}
 */
export function repitch(buffer, ratio) {
  const out = new Float32Array(Math.floor((buffer.length - 1) / ratio) + 1);
  for (let i = 0; i < out.length; i++) {
    const at = i * ratio;
    const before = Math.floor(at);
    const after = Math.min(before + 1, buffer.length - 1);
    out[i] = buffer[before] + (buffer[after] - buffer[before]) * (at - before);
  }
  out[out.length - 1] = 0;
  return out;
}

/**
 * Returns a buffer's highest absolute sample.
 *
 * @param {Float32Array} buffer
 * @returns {number}
 */
export function peak(buffer) {
  let highest = 0;
  for (let i = 0; i < buffer.length; i++) {
    highest = Math.max(highest, Math.abs(buffer[i]));
  }
  return highest;
}

/**
 * Returns a buffer's root mean square over its whole length.
 *
 * @param {Float32Array} buffer
 * @returns {number}
 */
export function rms(buffer) {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i] * buffer[i];
  }
  return Math.sqrt(sum / Math.max(1, buffer.length));
}

/**
 * Scales a buffer so that its peak is at a level.
 *
 * @param {Float32Array} buffer
 * @param {number} [to]
 * @returns {Float32Array} A copy, unscaled when the buffer is silent.
 */
export function normalize(buffer, to = 1) {
  const highest = peak(buffer);
  return gain(buffer, highest > 0 ? to / highest : 1);
}

/**
 * Scales a buffer to a loudness, or to a peak when that is reached first.
 *
 * @param {Float32Array} buffer
 * @param {number} rmsDb The root mean square to reach, in dBFS.
 * @param {number} peakDb The peak not to pass, in dBFS.
 * @returns {Float32Array} A copy, unscaled when the buffer is silent.
 */
export function level(buffer, rmsDb, peakDb) {
  const highest = peak(buffer);
  if (highest === 0) {
    return Float32Array.from(buffer);
  }
  const byLoudness = amplitude(rmsDb) / rms(buffer);
  const byPeak = amplitude(peakDb) / highest;
  return gain(buffer, Math.min(byLoudness, byPeak));
}

/**
 * Bends a buffer's loudest samples under a ceiling, leaving the rest alone.
 *
 * @param {Float32Array} buffer
 * @param {number} ceiling The amplitude no sample passes.
 * @param {number} [knee] The share of the ceiling below which nothing
 *   changes.
 * @returns {Float32Array}
 */
export function softLimit(buffer, ceiling, knee = 0.5) {
  const out = new Float32Array(buffer.length);
  const threshold = ceiling * knee;
  const span = ceiling - threshold;
  for (let i = 0; i < buffer.length; i++) {
    const size = Math.abs(buffer[i]);
    out[i] =
      size <= threshold
        ? buffer[i]
        : Math.sign(buffer[i]) *
          (threshold + span * Math.tanh((size - threshold) / span));
  }
  return out;
}
