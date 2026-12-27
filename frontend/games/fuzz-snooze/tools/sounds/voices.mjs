// What makes a recipe into its sound, on `@fz/dev/synth`: the two voices every
// sound of the game is made of, a tone and a hiss, and their blend.

import {
  TAU,
  fade,
  filter,
  fit,
  gain,
  glide,
  lfo,
  mix,
  noise,
  onePole,
  osc,
  pitch,
  riseAndFall,
} from "@fz/dev/synth";

/** @import { Layer, Signal, Waveform } from "@fz/dev/synth" */

/**
 * What a tone and a hiss have in common: when it plays, where it glides and
 * how its level moves. Times are in seconds, and pitches and rates in Hz.
 *
 * @typedef {object} Voice
 * @property {number} [at] When it starts, at once unless given.
 * @property {number} seconds How long it lasts.
 * @property {number} from Its pitch, or the middle of its band, as it starts.
 * @property {number} [to] Its pitch or its middle as it ends, where it glides.
 * @property {number} gain Its level at its loudest, 1 for a wave, or for the middle of a band, at full scale.
 * @property {number} [attack] How long it takes to rise to its loudest.
 * @property {number} curve How it dies away after: in a straight line at 1, and sooner the higher.
 * @property {number} [flutter] How often a second it is chopped, cut down for the second half of each turn.
 */

/**
 * A pitched voice, which rises over 5 ms unless given an attack.
 *
 * @typedef {Voice & ToneAlone} Tone
 */

/**
 * What only a tone has.
 *
 * @typedef {object} ToneAlone
 * @property {Waveform} [wave] Its shape, a sine unless given.
 * @property {{ readonly rate: number, readonly by: number }} [wobble] Its vibrato: how often a second, and how far each way, as a share of its pitch.
 */

/**
 * A voice of noise through a band, which rises over 3 ms unless given an
 * attack.
 *
 * @typedef {Voice & HissAlone} Hiss
 */

/**
 * What only a hiss has.
 *
 * @typedef {object} HissAlone
 * @property {number} narrow How narrow its band is: its middle over its width.
 * @property {number} seed What its noise is drawn from, a whole number.
 */

/**
 * A sound, as the voices that make it.
 *
 * @typedef {object} Recipe
 * @property {string} name Its name in the sprite, one of the view's `SOUNDS`.
 * @property {readonly Tone[]} [tones]
 * @property {readonly Hiss[]} [hisses]
 * @property {number} gain How loud its voices are together, 1 for as loud as they are given.
 * @property {number} [soften] Over this, in Hz, the whole of it is gently cut.
 */

/** How much of a tone is left where its flutter cuts it down. */
const TONE_FLUTTERS_TO = 0.1;

/** How much of a hiss is left where its flutter cuts it down. */
const HISS_FLUTTERS_TO = 0;

/** How long a sound stays silent after its last voice ends, in seconds, which a softened one dies away in. */
const SILENT_AFTER = 0.01;

/** How long a sound's very end fades out, in seconds, so it never clicks. */
const FADE_OUT = 0.004;

/**
 * Returns a tone as the mix lays it.
 *
 * @param {Tone} tone
 * @returns {Layer}
 */
function toneLayer({ wave = "sine", wobble, attack = 0.005, ...tone }) {
  const { seconds, from, to = from } = tone;
  const glided = glide(from, to, seconds, seconds);
  const path = wobble
    ? gain(glided, lfo(1, wobble.by, wobble.rate, seconds))
    : glided;
  return shaped(
    osc(wave, path, seconds),
    { ...tone, attack },
    TONE_FLUTTERS_TO,
  );
}

/**
 * Returns a hiss as the mix lays it.
 *
 * @param {Hiss} hiss
 * @returns {Layer}
 */
function hissLayer({ narrow, seed, attack = 0.003, ...hiss }) {
  const { seconds, from, to = from } = hiss;
  const band = filter(
    noise("white", seconds, seed),
    "bp",
    glide(from, to, seconds, seconds),
    narrow,
  );
  return shaped(band, { ...hiss, attack }, HISS_FLUTTERS_TO);
}

/**
 * Returns a voice's sound as the mix lays it, at its start and its gain:
 * risen over its attack, dying away to its end, and chopped where it
 * flutters.
 *
 * @param {Signal} x
 * @param {Voice & { readonly attack: number }} voice
 * @param {number} fluttersTo How much is left where the flutter cuts it down.
 * @returns {Layer}
 */
function shaped(x, voice, fluttersTo) {
  const { at = 0, seconds, gain: level, attack, curve, flutter } = voice;
  const whole = gain(x, riseAndFall(attack, seconds, 1, curve));
  const chopped =
    flutter === undefined
      ? whole
      : gain(whole, (t) => (Math.sin(TAU * flutter * t) < 0 ? fluttersTo : 1));
  return { x: chopped, at, gain: level };
}

/**
 * Returns a recipe's sound: its voices together, softened where it says so,
 * and silent at its very end.
 *
 * @param {Recipe} recipe
 * @returns {Signal}
 */
export function blended({ tones = [], hisses = [], gain: level, soften }) {
  const ends = [...tones, ...hisses].map(({ at = 0, seconds }) => at + seconds);
  const whole = fit(
    mix([...tones.map(toneLayer), ...hisses.map(hissLayer)]),
    Math.max(...ends) + SILENT_AFTER,
  );
  const soft = soften === undefined ? whole : onePole(whole, soften);
  return fade(gain(soft, level), 0, FADE_OUT);
}

/**
 * Returns the tones of a run of notes, played alike one after another.
 *
 * @param {readonly string[]} notes Each by its name, such as "C5".
 * @param {number} every How long after one the next starts, in seconds.
 * @param {Omit<Tone, "at" | "from" | "to">} alike What they have in common.
 * @returns {Tone[]}
 */
export function runOf(notes, every, alike) {
  return notes.map((note, index) => ({
    ...alike,
    at: index * every,
    from: pitch(note),
  }));
}
