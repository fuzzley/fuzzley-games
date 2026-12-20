/**
 * Makes sound from numbers: tones, hiss and filters as plain arrays of
 * samples, with no recording and no library behind them.
 *
 * It runs the same in Node and in a browser, so the page to play makes its
 * sounds with the code that wrote the sprite.
 */

/** How many samples make a second. */
export const RATE = 44100;

/**
 * @typedef {object} Tone A pitched voice.
 * @property {number} at When it starts, in seconds.
 * @property {number} for How long it lasts, in seconds.
 * @property {number} from Its pitch at the start, in hertz.
 * @property {number} [to] Its pitch at the end, where it glides.
 * @property {"sine" | "triangle" | "square" | "saw"} [wave]
 * @property {number} [gain] From 0 to 1.
 * @property {number} [attack] The time to rise to full, in seconds.
 * @property {number} [curve] How fast it dies away: 1 is a straight line, more is quicker.
 * @property {number} [wobble] The rate of a vibrato, in hertz.
 * @property {number} [wobbleBy] The depth of the vibrato, as a share of the pitch.
 * @property {number} [flutter] The rate at which its loudness is chopped, in hertz.
 */

/**
 * @typedef {object} Hiss A voice of noise, passed through a filter.
 * @property {number} at
 * @property {number} for
 * @property {number} from The filter's middle at the start, in hertz.
 * @property {number} [to]
 * @property {number} [width] How narrow the filter is: more is narrower.
 * @property {number} [gain]
 * @property {number} [attack]
 * @property {number} [curve]
 * @property {number} [flutter]
 */

/**
 * @typedef {object} Recipe A sound, as the voices that make it.
 * @property {Tone[]} [tones]
 * @property {Hiss[]} [hiss]
 * @property {number} [gain] The loudness of the whole, from 0 to 1.
 * @property {number} [soften] A low-pass over the whole, in hertz.
 */

/**
 * Returns dice that give the same numbers each time, so a sound is the same
 * every time it is made.
 *
 * @param {number} seed
 * @returns {() => number}
 */
function dice(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns how loud a voice is at a moment of its life.
 *
 * @param {number} t The time since it began.
 * @param {number} length
 * @param {number} attack
 * @param {number} curve
 * @returns {number}
 */
function shape(t, length, attack, curve) {
  if (t < 0 || t >= length) return 0;
  if (t < attack) return t / attack;
  const left = 1 - (t - attack) / (length - attack);
  return Math.pow(left, curve);
}

/**
 * Returns one cycle's value of a wave at a phase from 0 to 1.
 *
 * @param {"sine" | "triangle" | "square" | "saw"} wave
 * @param {number} phase
 * @returns {number}
 */
function cycle(wave, phase) {
  if (wave === "triangle") return 1 - 4 * Math.abs(phase - 0.5);
  if (wave === "square") return phase < 0.5 ? 0.6 : -0.6;
  if (wave === "saw") return 0.7 * (2 * phase - 1);
  return Math.sin(2 * Math.PI * phase);
}

/**
 * Makes a recipe into samples from -1 to 1.
 *
 * @param {Recipe} recipe
 * @param {number} [seed] Picks the noise, where the recipe has any.
 * @returns {Float32Array}
 */
export function render(recipe, seed = 1) {
  const tones = recipe.tones ?? [];
  const hiss = recipe.hiss ?? [];
  const end = Math.max(
    0,
    ...tones.map((tone) => tone.at + tone.for),
    ...hiss.map((one) => one.at + one.for),
  );
  const out = new Float32Array(Math.ceil((end + 0.01) * RATE));

  for (const tone of tones) {
    const first = Math.floor(tone.at * RATE);
    const count = Math.floor(tone.for * RATE);
    let phase = 0;
    for (let index = 0; index < count; index++) {
      const t = index / RATE;
      const along = t / tone.for;
      let pitch =
        tone.from * Math.pow((tone.to ?? tone.from) / tone.from, along);
      if (tone.wobble)
        pitch *=
          1 + (tone.wobbleBy ?? 0.02) * Math.sin(2 * Math.PI * tone.wobble * t);
      phase = (phase + pitch / RATE) % 1;
      let loud =
        (tone.gain ?? 0.5) *
        shape(t, tone.for, tone.attack ?? 0.005, tone.curve ?? 2);
      if (tone.flutter)
        loud *=
          0.55 + 0.45 * Math.sign(Math.sin(2 * Math.PI * tone.flutter * t));
      out[first + index] =
        /** @type {number} */ (out[first + index]) +
        loud * cycle(tone.wave ?? "sine", phase);
    }
  }

  hiss.forEach((one, voice) => {
    const roll = dice(seed * 977 + voice * 131 + 7);
    const first = Math.floor(one.at * RATE);
    const count = Math.floor(one.for * RATE);
    // A state-variable filter, taking its band-pass output.
    let low = 0;
    let band = 0;
    const damp = 1 / (one.width ?? 2);
    for (let index = 0; index < count; index++) {
      const t = index / RATE;
      const along = t / one.for;
      const middle =
        one.from * Math.pow((one.to ?? one.from) / one.from, along);
      const f = 2 * Math.sin((Math.PI * Math.min(middle, RATE / 6.5)) / RATE);
      const high = roll() * 2 - 1 - low - damp * band;
      band += f * high;
      low += f * band;
      let loud =
        (one.gain ?? 0.5) *
        shape(t, one.for, one.attack ?? 0.003, one.curve ?? 2);
      if (one.flutter)
        loud *= 0.5 + 0.5 * Math.sign(Math.sin(2 * Math.PI * one.flutter * t));
      out[first + index] =
        /** @type {number} */ (out[first + index]) + loud * band;
    }
  });

  if (recipe.soften) {
    const k = 1 - Math.exp((-2 * Math.PI * recipe.soften) / RATE);
    let held = 0;
    for (let index = 0; index < out.length; index++) {
      held += k * ((out[index] ?? 0) - held);
      out[index] = held;
    }
  }
  const gain = recipe.gain ?? 1;
  // A few milliseconds of fade at the end, so no sound stops on a click.
  const fade = Math.floor(0.004 * RATE);
  for (let index = 0; index < out.length; index++) {
    const tail = Math.min(1, (out.length - 1 - index) / fade);
    out[index] = Math.max(
      -1,
      Math.min(1, /** @type {number} */ (out[index]) * gain * tail),
    );
  }
  return out;
}

/**
 * Returns the pitch of a note a number of semitones above the A that is 440 hertz.
 *
 * @param {number} semitones
 * @returns {number}
 */
export function note(semitones) {
  return 440 * Math.pow(2, semitones / 12);
}

/**
 * @typedef {object} Measure What a sound measures.
 * @property {number} ms Its length.
 * @property {number} peak Its loudest sample, in decibels under full.
 * @property {number} loudness Its average loudness, in decibels under full.
 * @property {number} middle The pitch its energy is centered on, in hertz.
 * @property {number} phone The share of its energy from 300 to 5,000 hertz, which a phone's speaker plays.
 */

/**
 * Measures a sound.
 *
 * @param {Float32Array} samples
 * @returns {Measure}
 */
export function measure(samples) {
  let peak = 0;
  let squares = 0;
  for (const sample of samples) {
    peak = Math.max(peak, Math.abs(sample));
    squares += sample * sample;
  }
  // The spectrum, by a plain Fourier transform of windowed pieces.
  const size = 2048;
  const power = new Float64Array(size / 2);
  for (let start = 0; start < samples.length; start += size / 2) {
    const re = new Float64Array(size);
    const im = new Float64Array(size);
    for (let index = 0; index < size; index++) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (size - 1));
      re[index] = (samples[start + index] ?? 0) * window;
    }
    transform(re, im);
    for (let bin = 0; bin < size / 2; bin++) {
      power[bin] =
        /** @type {number} */ (power[bin]) +
        /** @type {number} */ (re[bin]) ** 2 +
        /** @type {number} */ (im[bin]) ** 2;
    }
  }
  let total = 0;
  let weighted = 0;
  let phone = 0;
  power.forEach((value, bin) => {
    const hertz = (bin * RATE) / size;
    total += value;
    weighted += value * hertz;
    if (hertz >= 300 && hertz <= 5000) phone += value;
  });
  const db = (/** @type {number} */ value) =>
    Math.round(200 * Math.log10(Math.max(value, 1e-6))) / 10;
  return {
    ms: Math.round((1000 * samples.length) / RATE),
    peak: db(peak),
    loudness: db(Math.sqrt(squares / Math.max(1, samples.length))),
    middle: total > 0 ? Math.round(weighted / total) : 0,
    phone: total > 0 ? Math.round((100 * phone) / total) / 100 : 0,
  };
}

/**
 * Turns samples into their spectrum in place, by the fast Fourier transform.
 *
 * @param {Float64Array} re
 * @param {Float64Array} im
 * @returns {void}
 */
function transform(re, im) {
  const size = re.length;
  for (let index = 1, swap = 0; index < size; index++) {
    let bit = size >> 1;
    for (; swap & bit; bit >>= 1) swap ^= bit;
    swap ^= bit;
    if (index < swap) {
      const keptRe = /** @type {number} */ (re[index]);
      re[index] = /** @type {number} */ (re[swap]);
      re[swap] = keptRe;
      const keptIm = /** @type {number} */ (im[index]);
      im[index] = /** @type {number} */ (im[swap]);
      im[swap] = keptIm;
    }
  }
  for (let span = 2; span <= size; span <<= 1) {
    const angle = (-2 * Math.PI) / span;
    for (let start = 0; start < size; start += span) {
      for (let index = 0; index < span / 2; index++) {
        const cos = Math.cos(angle * index);
        const sin = Math.sin(angle * index);
        const a = start + index;
        const b = a + span / 2;
        const bRe =
          /** @type {number} */ (re[b]) * cos -
          /** @type {number} */ (im[b]) * sin;
        const bIm =
          /** @type {number} */ (re[b]) * sin +
          /** @type {number} */ (im[b]) * cos;
        re[b] = /** @type {number} */ (re[a]) - bRe;
        im[b] = /** @type {number} */ (im[a]) - bIm;
        re[a] = /** @type {number} */ (re[a]) + bRe;
        im[a] = /** @type {number} */ (im[a]) + bIm;
      }
    }
  }
}
