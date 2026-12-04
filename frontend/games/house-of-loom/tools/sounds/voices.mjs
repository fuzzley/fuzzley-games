// What the recipes share, each the design's own
// (docs/archive/fuzz-dress-up/sound/sounds.mjs and synth.mjs) built again of
// `@fz/dev/synth`'s signals: the envelopes a part of a sound is shaped by, a
// pitch that springs, a felt tick and click, a felt thump, thud and pat, a
// swish of cloth, a puff of fluff and static crackle, a soft pip and a bloop,
// the bells, a wooden knock and a pass of the loom, and the small room every
// sound is heard in.

import {
  SR,
  filter,
  fit,
  gain,
  glide,
  mix,
  modes,
  noise,
  osc,
  pitch,
  reverb,
  samples,
  scatter,
  unit,
} from "@fz/dev/synth";

/** @import { Layer, Param, Signal } from "@fz/dev/synth" */

/**
 * Describes an envelope as the design's synth draws one, each time in
 * seconds: a rise along a raised cosine, a curved fall to a level it holds,
 * and a release along a raised cosine that ends at zero with the sound.
 *
 * @typedef {object} Envelope
 * @property {number} attack
 * @property {number} [decay] None unless given.
 * @property {number} [sustain] The level it holds, from 0 to 1, 1 unless given.
 * @property {number} release How long before the sound's end it starts to fall.
 */

/**
 * One sine partial of a bell.
 *
 * @typedef {object} Partial
 * @property {number} ratio Its pitch, as a multiple of the note's.
 * @property {number} gain
 * @property {number} decay The seconds it takes to fall 60 dB.
 */

/** How far, in nepers, an envelope's decay falls before it reaches its sustain. */
const FALL = 4;

/**
 * The bell the wishes ring: four partials at whole ratios, the higher
 * dying sooner.
 *
 * @type {readonly Partial[]}
 */
const SOFT_BELL = [
  { ratio: 1, gain: 1, decay: 1 },
  { ratio: 2, gain: 0.28, decay: 0.55 },
  { ratio: 3, gain: 0.1, decay: 0.3 },
  { ratio: 4.2, gain: 0.05, decay: 0.18 },
];

/**
 * A high note's bell, from C6 up, short and nearly pure.
 *
 * @type {readonly Partial[]}
 */
const HIGH_BELL = [
  { ratio: 1, gain: 1, decay: 0.45 },
  { ratio: 2, gain: 0.14, decay: 0.25 },
  { ratio: 3, gain: 0.04, decay: 0.15 },
];

/**
 * The hum an octave under a high note, as strong as the note, which carries
 * it on a small speaker.
 *
 * @type {readonly Partial[]}
 */
const HUM = [{ ratio: 0.5, gain: 1, decay: 0.5 }];

/**
 * A wooden bar's partials, uneven and soon gone, which knock rather than
 * ring.
 *
 * @type {readonly Partial[]}
 */
const WOOD = [
  { ratio: 1, gain: 1, decay: 0.16 },
  { ratio: 2.76, gain: 0.35, decay: 0.06 },
  { ratio: 5.4, gain: 0.12, decay: 0.03 },
];

/** How long the small room rings, in seconds, until 60 dB down. */
const ROOM_DECAY = 0.22;

/**
 * How loud the room is under a sound: as loud as the design's, about 21 dB
 * under each of its dry sounds on the whole, which its six combs reached at
 * a level of 0.14 and the house's eight combs and four all-passes, at this
 * size, reach at 0.09.
 */
const ROOM_MIX = 0.09;

/** How much of the room's highs each echo loses: a one-pole's, at 3 kHz. */
const ROOM_DAMP = Math.exp((-2 * Math.PI * 3000) / SR);

/**
 * The room's size against the house's stock room: half, so its echoes come
 * 13 to 18 ms apart, as the design's 10 to 21 ms do.
 */
const ROOM_SIZE = 0.5;

/**
 * Returns a sound shaped by an envelope over its whole length.
 *
 * @param {Signal} x
 * @param {Envelope} envelope
 * @returns {Signal}
 */
export function enveloped(x, { attack, decay = 0, sustain = 1, release }) {
  const floor = Math.exp(-FALL);
  return x.map((v, i) => {
    const t = i / SR;
    let level = sustain;
    if (t < attack) {
      level = 0.5 - 0.5 * Math.cos((Math.PI * t) / attack);
    } else if (t < attack + decay) {
      const fall = Math.exp((-FALL * (t - attack)) / decay);
      level = sustain + ((1 - sustain) * (fall - floor)) / (1 - floor);
    }
    const left = (x.length - 1 - i) / SR;
    if (left < release) {
      level *= 0.5 - 0.5 * Math.cos((Math.PI * left) / release);
    }
    return v * level;
  });
}

/**
 * Returns a sound given a soft attack and a fall that reaches zero at its
 * end.
 *
 * @param {Signal} x
 * @param {number} attack In seconds.
 * @returns {Signal}
 */
export function plucked(x, attack) {
  const seconds = x.length / SR;
  return enveloped(x, {
    attack,
    decay: Math.max(0, seconds - attack - 0.003),
    sustain: 0,
    release: 0.003,
  });
}

/**
 * Returns a sound given a slow rise and a slow fall, at its full level
 * between them.
 *
 * @param {Signal} x
 * @param {number} attack In seconds.
 * @param {number} release In seconds.
 * @returns {Signal}
 */
export function swelled(x, attack, release) {
  return enveloped(x, { attack, release });
}

/**
 * Returns a sound given the shape of a soft blow: a quick rise, then one
 * long round fall.
 *
 * @param {Signal} x
 * @returns {Signal}
 */
function blown(x) {
  const seconds = x.length / SR;
  return swelled(x, Math.min(0.005, seconds / 5), seconds * 0.85);
}

/**
 * Returns sounds laid side by side, each from its own start and at its own
 * level, cut to a length, as a recipe lays its parts into a stretch of
 * silence.
 *
 * @param {number} seconds
 * @param {readonly (Signal | Layer)[]} layers
 * @returns {Signal}
 */
export function laid(seconds, layers) {
  return fit(mix(layers), seconds);
}

/**
 * Returns a soft square wave at a pitch that may move: a sine pressed
 * toward flat tops, so its harmonics fall away quickly.
 *
 * @param {Param} freq In Hz.
 * @param {number} seconds
 * @returns {Signal}
 */
export function softSquare(freq, seconds) {
  const drive = 2.5;
  return osc("sine", freq, seconds).map(
    (v) => Math.tanh(drive * v) / Math.tanh(drive),
  );
}

/**
 * Returns a sound whose loudness pulses with a sine.
 *
 * @param {Signal} x
 * @param {number} depth How far each pulse dips, from 0 to 1.
 * @param {number} speed Pulses a second.
 * @returns {Signal}
 */
export function tremolo(x, depth, speed) {
  return gain(
    x,
    (t) => 1 - depth * (0.5 - 0.5 * Math.cos(2 * Math.PI * speed * t)),
  );
}

/**
 * Returns a pitch, in Hz a sample, that springs about another as it comes
 * to rest.
 *
 * @param {Signal} center
 * @param {number} depth The first swing, as a share of the center.
 * @param {number} speed Swings a second.
 * @param {number} settle Seconds for the swing to fall to about a third.
 * @returns {Signal}
 */
export function sprung(center, depth, speed, settle) {
  return center.map((freq, i) => {
    const t = i / SR;
    const swing = depth * Math.exp(-t / settle);
    return freq * (1 + swing * Math.sin(2 * Math.PI * speed * t));
  });
}

/**
 * Returns a felt tick: a breath of band-passed noise over a muted note that
 * settles from just above its pitch.
 *
 * @param {number} freq The note's pitch, in Hz.
 * @param {number} seconds
 * @param {number} air The noise's share of the tick, from 0 to 1.
 * @param {number} seed
 * @returns {Signal}
 */
export function tick(freq, seconds, air, seed) {
  const breath = plucked(
    filter(noise("white", seconds, seed), "bp", freq * 1.6, 1),
    0.002,
  );
  const settle = glide(freq * 1.2, freq, seconds * 0.3, seconds);
  const note = plucked(osc("sine", settle, seconds), 0.003);
  return mix([
    { x: note, gain: 1 - air },
    { x: unit(breath), gain: air },
  ]);
}

/**
 * Returns a small click: a very short burst of narrow noise, at full scale.
 *
 * @param {number} freq The middle of its band, in Hz.
 * @param {number} seconds
 * @param {number} seed
 * @returns {Signal}
 */
export function click(freq, seconds, seed) {
  return unit(
    plucked(filter(noise("white", seconds, seed), "bp", freq, 2.2), 0.0015),
  );
}

/**
 * Returns a bare thump: a sine that drops in pitch as it dies.
 *
 * @param {number} from In Hz.
 * @param {number} to In Hz.
 * @param {number} seconds
 * @returns {Signal}
 */
export function thump(from, to, seconds) {
  return blown(osc("sine", glide(from, to, seconds * 0.4, seconds), seconds));
}

/**
 * Returns a felt thud: a thump under a slap of dull noise, which is the
 * part a small speaker plays.
 *
 * @param {number} from In Hz.
 * @param {number} to In Hz.
 * @param {number} seconds
 * @param {number} slap The noise's share of the thud, from 0 to 1.
 * @param {number} seed
 * @returns {Signal}
 */
export function thud(from, to, seconds, slap, seed) {
  const felt = blown(
    filter(noise("white", seconds * 0.8, seed), "bp", 850, 0.7),
  );
  return mix([
    { x: thump(from, to, seconds), gain: 1 - slap },
    { x: unit(felt), gain: slap },
  ]);
}

/**
 * Returns a soft pat of felt, as a fuzzball makes when it lands.
 *
 * @param {number} freq The pitch it settles on, in Hz.
 * @param {number} seed
 * @returns {Signal}
 */
export function pat(freq, seed) {
  return thud(freq * 1.5, freq, 0.05, 0.54, seed);
}

/**
 * Returns a swish of cloth at full scale: pink noise through a band that
 * sweeps, filtered twice so the sweep is heard.
 *
 * @param {number} from The band's middle at its start, in Hz.
 * @param {number} to The band's middle at its end, in Hz.
 * @param {number} seconds
 * @param {number} q How narrow the band is.
 * @param {number} rise The share of the swish spent growing louder.
 * @param {number} seed
 * @returns {Signal}
 */
export function swish(from, to, seconds, q, rise, seed) {
  const sweep = glide(from, to, seconds, seconds);
  const wide = filter(noise("pink", seconds, seed), "bp", sweep, q);
  const swept = filter(wide, "bp", sweep, q);
  return unit(swelled(swept, seconds * rise, seconds * (1 - rise) * 0.9));
}

/**
 * Returns a puff of fluff: a quick, dull breath that sinks.
 *
 * @param {number} seconds
 * @param {number} seed
 * @returns {Signal}
 */
export function puff(seconds, seed) {
  return swish(1500, 650, seconds, 0.8, 0.15, seed);
}

/**
 * Returns static crackle at full scale: tiny bursts of noise at seeded
 * moments, each of its own length and loudness, through a narrow band.
 *
 * @param {number} seconds
 * @param {number} count How many bursts.
 * @param {number} lean Above 1, it crowds them toward its end.
 * @param {number} seed
 * @returns {Signal}
 */
export function crackle(seconds, count, lean, seed) {
  const ticks = scatter({
    count,
    seconds: seconds - 0.016,
    seed,
    bias: 1 / lean,
    grain: (_, random) => {
      const burst = noise(
        "white",
        0.006 + 0.008 * random(),
        Math.floor(random() * 2 ** 32),
      );
      return gain(plucked(burst, 0.0007), 0.35 + 0.65 * random());
    },
  });
  const narrow = filter(fit(ticks, seconds), "bp", 2600, 1.2);
  return unit(filter(narrow, "lp", 4000, 0.7));
}

/**
 * Returns a plain soft pip on one note: a sine with a little of a triangle
 * and of its octave.
 *
 * @param {number} freq In Hz.
 * @param {number} seconds
 * @returns {Signal}
 */
export function pip(freq, seconds) {
  return plucked(
    mix([
      osc("sine", freq, seconds),
      { x: osc("tri", freq, seconds), gain: 0.3 },
      { x: osc("sine", 2 * freq, seconds), gain: 0.25 },
    ]),
    0.005,
  );
}

/**
 * Returns a bloop: a sine that falls, then turns up as a bubble's plop
 * does, each pitch in Hz.
 *
 * @param {number} from
 * @param {number} low The pitch it falls to.
 * @param {number} lift The pitch the plop ends on.
 * @param {number} seconds
 * @returns {Signal}
 */
export function bloop(from, low, lift, seconds) {
  const fallEnds = seconds * 0.6;
  const liftEnds = seconds * 0.85;
  /**
   * Returns the bloop's pitch at a time, moving by equal ratios in equal
   * times, as a pitch does.
   *
   * @param {number} t
   * @returns {number}
   */
  const bend = (t) =>
    t < fallEnds
      ? from * (low / from) ** (t / fallEnds)
      : low *
        (lift / low) ** Math.min(1, (t - fallEnds) / (liftEnds - fallEnds));
  return swelled(osc("sine", bend, seconds), 0.008, seconds * 0.3);
}

/**
 * Returns a bell's note: sine partials struck together, each dying away at
 * its own pace, faded in over an attack and out over its last 5 ms, each
 * along a raised cosine.
 *
 * @param {number} freq In Hz.
 * @param {number} seconds
 * @param {readonly Partial[]} partials Those above 0.45 of the sample rate are left out.
 * @param {number} attack In seconds.
 * @returns {Signal}
 */
export function bell(freq, seconds, partials, attack) {
  const struck = modes(
    partials
      .filter(({ ratio }) => freq * ratio <= 0.45 * SR)
      .map(({ ratio, gain: level, decay }) => ({
        freq: freq * ratio,
        gain: level,
        decay,
      })),
    seconds,
  );
  return swelled(struck, attack, Math.min(0.005, seconds / 2));
}

/**
 * Returns a soft bell's note, as each wish rings.
 *
 * @param {number} freq In Hz.
 * @param {number} seconds
 * @returns {Signal}
 */
export function softBell(freq, seconds) {
  return bell(freq, seconds, SOFT_BELL, 0.005);
}

/**
 * Returns a high bell's note over a hum an octave below, which blooms a
 * moment later and is about as strong as the note: what gives a note from
 * C6 up its warmth, and its share of energy under 900 Hz.
 *
 * @param {number} freq In Hz.
 * @param {number} seconds
 * @returns {Signal}
 */
export function highBell(freq, seconds) {
  return mix([
    bell(freq, seconds, HIGH_BELL, 0.004),
    bell(freq, seconds, HUM, 0.014),
  ]);
}

/**
 * Returns a soft wooden knock: a short note with a wooden bar's uneven
 * partials, and a small click on its front.
 *
 * @param {number} freq In Hz.
 * @param {number} seconds
 * @param {number} seed The click's.
 * @returns {Signal}
 */
export function wood(freq, seconds, seed) {
  return mix([
    bell(freq, seconds, WOOD, 0.003),
    { x: click(freq * 3, 0.015, seed), gain: 0.3 },
  ]);
}

/**
 * Returns one pass of the loom: two wooden clacks, on E4 and G4, with the
 * shuttle's swish between them.
 *
 * @returns {Signal}
 */
export function weaving() {
  return laid(0.31, [
    { x: wood(pitch("E4"), 0.1, 163), gain: 0.8 },
    { x: swish(800, 1800, 0.14, 1.2, 0.5, 164), at: 0.05, gain: 0.5 },
    { x: wood(pitch("G4"), 0.1, 165), at: 0.2, gain: 0.8 },
  ]);
}

/**
 * Returns a sound in the small, soft room every sound is heard in, its tail
 * running on past the sound's end.
 *
 * @param {Signal} x
 * @param {number} [wet] The room's level, as a multiple of the shared one, 1 unless given.
 * @returns {Signal}
 */
export function room(x, wet = 1) {
  return reverb(x, {
    decay: ROOM_DECAY,
    mix: ROOM_MIX * wet,
    damp: ROOM_DAMP,
    size: ROOM_SIZE,
    predelay: 0,
  });
}

/**
 * Returns a level that moves in a straight line from one value to another
 * over a time, a sample at a time, to shape a sound as long.
 *
 * @param {number} seconds
 * @param {number} from
 * @param {number} to
 * @returns {Signal}
 */
export function ramp(seconds, from, to) {
  const n = samples(seconds);
  return Float64Array.from(
    { length: n },
    (_, i) => from + ((to - from) * i) / Math.max(1, n - 1),
  );
}
