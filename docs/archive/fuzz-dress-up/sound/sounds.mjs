/**
 * The recipes for the sound effects of Liana's House of Loom, each built from
 * the instrument in `synth.mjs`.
 */

import {
  RATE,
  adsr,
  bell,
  biquad,
  createRandom,
  fade,
  gain,
  glide,
  level,
  mixInto,
  normalize,
  noteHz,
  onePole,
  oscillator,
  path,
  pinkNoise,
  ramp,
  resize,
  room,
  shape,
  silence,
  tremolo,
  whiteNoise,
  wobble,
} from "./synth.mjs";

/** @import { Partial } from "./synth.mjs" */

/**
 * One sound effect of the game.
 *
 * @typedef {object} Sound
 * @property {string} line When the sound plays.
 * @property {(rate: number) => Float32Array} make
 */

const PEAK_DB = -3.5;
const ROOM_MIX = 0.14;
const ROOM_DECAY = 0.22;
const ROOM_DAMPING = 3000;
const TOP_HZ = 4800;
const RUMBLE_HZ = 90;

/** @type {Partial[]} */
const SOFT_BELL = [
  { ratio: 1, gain: 1, decay: 1 },
  { ratio: 2, gain: 0.28, decay: 0.55 },
  { ratio: 3, gain: 0.1, decay: 0.3 },
  { ratio: 4.2, gain: 0.05, decay: 0.18 },
];

/** @type {Partial[]} */
const RINGING_BELL = [
  { ratio: 1, gain: 1, decay: 2.6 },
  { ratio: 2, gain: 0.28, decay: 1.2 },
  { ratio: 3, gain: 0.1, decay: 0.5 },
  { ratio: 4.2, gain: 0.05, decay: 0.25 },
];

/** @type {Partial[]} */
const DOOR_BELL = [
  { ratio: 1, gain: 1, decay: 1 },
  { ratio: 1.005, gain: 0.5, decay: 1 },
  { ratio: 2, gain: 0.45, decay: 0.7 },
  { ratio: 2.76, gain: 0.3, decay: 0.5 },
  { ratio: 4.07, gain: 0.18, decay: 0.3 },
  { ratio: 5.4, gain: 0.1, decay: 0.2 },
];

/** @type {Partial[]} */
const HIGH_BELL = [
  { ratio: 1, gain: 1, decay: 0.45 },
  { ratio: 2, gain: 0.14, decay: 0.25 },
  { ratio: 3, gain: 0.04, decay: 0.15 },
];

/** @type {Partial[]} */
const HUM = [{ ratio: 0.5, gain: 1, decay: 0.5 }];

/** @type {Partial[]} */
const GLASS = [
  { ratio: 1, gain: 1, decay: 0.35 },
  { ratio: 2.76, gain: 0.18, decay: 0.16 },
  { ratio: 5.4, gain: 0.05, decay: 0.08 },
];

/** @type {Partial[]} */
const WOOD = [
  { ratio: 1, gain: 1, decay: 0.16 },
  { ratio: 2.76, gain: 0.35, decay: 0.06 },
  { ratio: 5.4, gain: 0.12, decay: 0.03 },
];

/**
 * Gives a buffer a soft attack and a decay that reaches zero at its end.
 *
 * @param {Float32Array} buffer
 * @param {number} attack
 * @param {number} rate
 * @returns {Float32Array}
 */
function pluck(buffer, attack, rate) {
  const seconds = buffer.length / rate;
  const decay = Math.max(0, seconds - attack - 0.003);
  return shape(buffer, adsr(seconds, attack, decay, 0, 0.003, rate));
}

/**
 * Gives a buffer a slow rise and a slow fall, at full level between them.
 *
 * @param {Float32Array} buffer
 * @param {number} attack
 * @param {number} release
 * @param {number} rate
 * @returns {Float32Array}
 */
function swell(buffer, attack, release, rate) {
  const seconds = buffer.length / rate;
  return shape(buffer, adsr(seconds, attack, 0, 1, release, rate));
}

/**
 * Gives a buffer the shape of a soft blow: a quick rise, then one long round
 * fall, with no sharp edge to it.
 *
 * @param {Float32Array} buffer
 * @param {number} rate
 * @returns {Float32Array}
 */
function blow(buffer, rate) {
  const seconds = buffer.length / rate;
  return swell(buffer, Math.min(0.005, seconds / 5), seconds * 0.85, rate);
}

/**
 * Renders a felt tick: a breath of band-passed noise over a muted note that
 * settles from just above its pitch.
 *
 * @param {number} hz
 * @param {number} seconds
 * @param {number} air The noise's share of the tick, from 0 to 1.
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function tick(hz, seconds, air, seed, rate) {
  const noise = whiteNoise(seconds, createRandom(seed), rate);
  const breath = pluck(biquad(noise, "band", hz * 1.6, 1, rate), 0.002, rate);
  const settle = glide(hz * 1.2, hz, seconds * 0.3);
  const note = pluck(oscillator("sine", settle, seconds, rate), 0.003, rate);
  return mixInto(gain(note, 1 - air), normalize(breath), 0, air, rate);
}

/**
 * Renders a small click: a very short burst of narrow noise.
 *
 * @param {number} hz
 * @param {number} seconds
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function click(hz, seconds, seed, rate) {
  const noise = whiteNoise(seconds, createRandom(seed), rate);
  return normalize(pluck(biquad(noise, "band", hz, 2.2, rate), 0.0015, rate));
}

/**
 * Renders a bare thump: a sine that drops in pitch as it dies.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} seconds
 * @param {number} rate
 * @returns {Float32Array}
 */
function thump(from, to, seconds, rate) {
  const drop = glide(from, to, seconds * 0.4);
  return blow(oscillator("sine", drop, seconds, rate), rate);
}

/**
 * Renders a felt thud: a thump under a slap of dull noise, which is the part
 * a small speaker plays.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} seconds
 * @param {number} slap The noise's share of the thud, from 0 to 1.
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function thud(from, to, seconds, slap, seed, rate) {
  const noise = whiteNoise(seconds * 0.8, createRandom(seed), rate);
  const felt = blow(biquad(noise, "band", 850, 0.7, rate), rate);
  const out = gain(thump(from, to, seconds, rate), 1 - slap);
  return mixInto(out, normalize(felt), 0, slap, rate);
}

/**
 * Renders a soft pat, as a fuzzball makes when it lands.
 *
 * @param {number} hz The pitch the pat settles on.
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function pat(hz, seed, rate) {
  return thud(hz * 1.5, hz, 0.05, 0.54, seed, rate);
}

/**
 * Renders a swish: pink noise through a band that sweeps, filtered twice so
 * that the sweep is heard.
 *
 * @param {number} from The band's center at the start, in hertz.
 * @param {number} to
 * @param {number} seconds
 * @param {number} q
 * @param {number} rise The share of the swish spent growing louder.
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function swish(from, to, seconds, q, rise, seed, rate) {
  const noise = pinkNoise(seconds, createRandom(seed), rate);
  const sweep = glide(from, to, seconds);
  const wide = biquad(noise, "band", sweep, q, rate);
  const swept = biquad(wide, "band", sweep, q, rate);
  const release = seconds * (1 - rise) * 0.9;
  return normalize(swell(swept, seconds * rise, release, rate));
}

/**
 * Renders a puff of fluff: a quick, dull breath that sinks.
 *
 * @param {number} seconds
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function puff(seconds, seed, rate) {
  return swish(1500, 650, seconds, 0.8, 0.15, seed, rate);
}

/**
 * Renders static crackle: tiny bursts of noise at seeded moments.
 *
 * @param {number} seconds
 * @param {number} count
 * @param {number} lean Above 1 crowds the ticks toward the end.
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function crackle(seconds, count, lean, seed, rate) {
  const random = createRandom(seed);
  const out = silence(seconds, rate);
  for (let i = 0; i < count; i++) {
    const start = (seconds - 0.016) * random() ** (1 / lean);
    const burst = whiteNoise(0.006 + 0.008 * random(), random, rate);
    const size = 0.35 + 0.65 * random();
    mixInto(out, pluck(burst, 0.0007, rate), start, size, rate);
  }
  const narrow = biquad(out, "band", 2600, 1.2, rate);
  return normalize(biquad(narrow, "low", 4000, 0.7, rate));
}

/**
 * Renders a soft bell note.
 *
 * @param {number} hz
 * @param {number} seconds
 * @param {number} rate
 * @returns {Float32Array}
 */
function softBell(hz, seconds, rate) {
  return bell(hz, seconds, SOFT_BELL, 0.005, rate);
}

/**
 * Renders a high bell note over a hum an octave below, which blooms a moment
 * later and is about as strong as the note.
 *
 * The hum is what gives a note from C6 up its warmth, and its share of
 * energy below 900 Hz.
 *
 * @param {number} hz
 * @param {number} seconds
 * @param {number} rate
 * @returns {Float32Array}
 */
function highBell(hz, seconds, rate) {
  const out = bell(hz, seconds, HIGH_BELL, 0.004, rate);
  return mixInto(out, bell(hz, seconds, HUM, 0.014, rate), 0, 1, rate);
}

/**
 * Renders a high pip that bends from one pitch to another, over the same hum
 * an octave below as a high bell.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} bend Seconds the bend takes.
 * @param {number} seconds
 * @param {number} rate
 * @returns {Float32Array}
 */
function highPip(from, to, bend, seconds, rate) {
  const top = oscillator("sine", glide(from, to, bend), seconds, rate);
  const hum = oscillator("sine", glide(from / 2, to / 2, bend), seconds, rate);
  const out = pluck(top, 0.004, rate);
  return mixInto(out, pluck(hum, 0.012, rate), 0, 0.95, rate);
}

/**
 * Renders a plain soft pip on one note.
 *
 * @param {number} hz
 * @param {number} seconds
 * @param {number} rate
 * @returns {Float32Array}
 */
function pip(hz, seconds, rate) {
  const out = oscillator("sine", hz, seconds, rate);
  mixInto(out, oscillator("triangle", hz, seconds, rate), 0, 0.3, rate);
  mixInto(out, oscillator("sine", 2 * hz, seconds, rate), 0, 0.25, rate);
  return pluck(out, 0.005, rate);
}

/**
 * Renders a bloop: a sine that falls, then turns up like a bubble's plop.
 *
 * @param {number} from
 * @param {number} low
 * @param {number} lift The pitch the plop ends on.
 * @param {number} seconds
 * @param {number} rate
 * @returns {Float32Array}
 */
function bloop(from, low, lift, seconds, rate) {
  const bend = path([
    [0, from],
    [seconds * 0.6, low],
    [seconds * 0.85, lift],
  ]);
  const tone = oscillator("sine", bend, seconds, rate);
  return swell(tone, 0.008, seconds * 0.3, rate);
}

/**
 * Renders a low, rounded bump whose second and third harmonics carry it on a
 * speaker too small for the note itself.
 *
 * @param {number} hz
 * @param {number} seconds
 * @param {number} rate
 * @returns {Float32Array}
 */
function bump(hz, seconds, rate) {
  const out = silence(seconds, rate);
  const gains = [0.7, 1, 0.5];
  for (let i = 0; i < gains.length; i++) {
    const note = hz * (i + 1);
    const droop = glide(note * 1.06, note, seconds * 0.5);
    mixInto(out, oscillator("sine", droop, seconds, rate), 0, gains[i], rate);
  }
  const round = adsr(seconds, 0.01, seconds * 0.4, 0.5, seconds * 0.45, rate);
  return shape(out, round);
}

/**
 * Renders static rising one level: crackle ticks over a hum that climbs to a
 * note and lands on it with a bell.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} seconds
 * @param {number} ticks
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function chargeUp(from, to, seconds, ticks, seed, rate) {
  const rise = seconds * 0.55;
  const buzz = oscillator("square", glide(from, to, rise), seconds, rate);
  const hum = biquad(buzz, "low", glide(900, 1700, rise), 0.7, rate);
  const out = gain(swell(hum, rise * 0.8, seconds * 0.35, rate), 0.35);
  mixInto(out, softBell(to, seconds - rise, rate), rise, 0.5, rate);
  mixInto(out, crackle(rise + 0.05, ticks, 1.4, seed, rate), 0, 0.7, rate);
  return out;
}

/**
 * Renders one scissor close: a short rising hiss that ends in a click.
 *
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function snip(seed, rate) {
  const out = silence(0.04, rate);
  mixInto(out, swish(2000, 3400, 0.028, 2.5, 0.5, seed, rate), 0, 0.9, rate);
  mixInto(out, click(3000, 0.018, seed + 1, rate), 0.022, 0.8, rate);
  return out;
}

/**
 * Renders a soft wooden knock: a short note with a wooden bar's uneven
 * partials, and a small click on its front.
 *
 * @param {number} hz
 * @param {number} seconds
 * @param {number} seed
 * @param {number} rate
 * @returns {Float32Array}
 */
function wood(hz, seconds, seed, rate) {
  const out = bell(hz, seconds, WOOD, 0.003, rate);
  return mixInto(out, click(hz * 3, 0.015, seed, rate), 0, 0.3, rate);
}

/**
 * Renders one tap on glass: a short clear note that dies away to nothing.
 *
 * @param {number} hz
 * @param {number} seconds
 * @param {number} rate
 * @returns {Float32Array}
 */
function glass(hz, seconds, rate) {
  return fade(bell(hz, seconds, GLASS, 0.002, rate), 0, seconds / 2, rate);
}

/**
 * Renders a wooden creak: a low rasping note that bends as the wood gives.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} seconds
 * @param {number} rate
 * @returns {Float32Array}
 */
function creak(from, to, seconds, rate) {
  const strain = glide(from, to, seconds * 0.8);
  const rub = oscillator("square", strain, seconds, rate);
  const narrow = biquad(rub, "band", 900, 2, rate);
  const giving = swell(narrow, seconds / 5, seconds / 2, rate);
  return normalize(tremolo(giving, 0.9, 38, rate));
}

/**
 * Renders one pass of the loom: two wooden clacks with the shuttle's swish
 * between them.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function weaving(rate) {
  const out = silence(0.31, rate);
  mixInto(out, wood(noteHz("E4"), 0.1, 103, rate), 0, 0.8, rate);
  mixInto(out, swish(800, 1800, 0.14, 1.2, 0.5, 104, rate), 0.05, 0.5, rate);
  mixInto(out, wood(noteHz("G4"), 0.1, 105, rate), 0.2, 0.8, rate);
  return out;
}

/**
 * Finishes a sound the way every sound is finished: the shared room, no
 * rumble, a dull top, an exact length that starts and ends at zero, and a
 * set loudness under the shared peak.
 *
 * @param {Float32Array} dry
 * @param {number} seconds The finished length.
 * @param {number} rmsDb
 * @param {number} rate
 * @param {number} [wet] The room's level, as a multiple of the shared one.
 * @returns {Float32Array}
 */
function finish(dry, seconds, rmsDb, rate, wet = 1) {
  const roomy = room(dry, ROOM_MIX * wet, ROOM_DECAY, ROOM_DAMPING, rate);
  const lean = onePole(roomy, "high", RUMBLE_HZ, rate);
  const soft = biquad(lean, "low", TOP_HZ, 0.54, rate);
  const dull = resize(biquad(soft, "low", TOP_HZ, 1.31, rate), seconds, rate);
  const whole = fade(dull, 0.003, Math.min(0.03, seconds / 4), rate);
  return level(whole, rmsDb, PEAK_DB);
}

/**
 * Renders the tick of changing shelf.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function tab(rate) {
  return finish(tick(noteHz("A5"), 0.04, 0.6, 11, rate), 0.055, -23, rate);
}

/**
 * Renders the lower, rounder tick of a button on a card.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function button(rate) {
  return finish(tick(noteHz("C5"), 0.055, 0.35, 12, rate), 0.07, -22, rate);
}

/**
 * Renders the light swish of a shelf's next page.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function page(rate) {
  return finish(swish(900, 2400, 0.08, 1.2, 0.4, 13, rate), 0.09, -24.8, rate);
}

/**
 * Renders undo's quick fall from E5 to C5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function undo(rate) {
  const dry = silence(0.115, rate);
  mixInto(dry, pip(noteHz("E5"), 0.06, rate), 0, 1, rate);
  mixInto(dry, pip(noteHz("C5"), 0.06, rate), 0.052, 0.9, rate);
  return finish(dry, 0.125, -22, rate);
}

/**
 * Renders everything coming off: a downward sweep and a puff of fluff.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function restart(rate) {
  const dry = silence(0.27, rate);
  const fall = glide(noteHz("A5"), noteHz("A4"), 0.2);
  const slide = swell(oscillator("sine", fall, 0.22, rate), 0.02, 0.12, rate);
  mixInto(dry, swish(2400, 500, 0.23, 1, 0.25, 14, rate), 0, 0.8, rate);
  mixInto(dry, slide, 0, 0.35, rate);
  mixInto(dry, puff(0.14, 15, rate), 0.12, 0.6, rate);
  return finish(dry, 0.28, -24, rate);
}

/**
 * Renders the tiny rising blip of picking a thing up.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function lift(rate) {
  const rise = glide(noteHz("C5"), noteHz("G5"), 0.035);
  const blip = swell(oscillator("sine", rise, 0.05, rate), 0.006, 0.03, rate);
  return finish(blip, 0.06, -21.5, rate);
}

/**
 * Renders the soft "fft" of a dragged thing let go away from the fuzzball.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function miss(rate) {
  const fft = swish(2000, 1000, 0.085, 1, 0.12, 16, rate);
  return finish(fft, 0.1, -24.9, rate);
}

/**
 * Renders a hat going on: a felt thud with a round C5 on top.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function hatOn(rate) {
  const dry = silence(0.15, rate);
  const rise = glide(noteHz("A4"), noteHz("C5"), 0.03);
  const note = oscillator("sine", rise, 0.14, rate);
  const round = adsr(0.14, 0.008, 0.04, 0.55, 0.08, rate);
  mixInto(
    dry,
    thud(noteHz("G4"), noteHz("C4"), 0.08, 0.3, 20, rate),
    0,
    0.8,
    rate,
  );
  mixInto(dry, shape(note, round), 0.006, 0.7, rate);
  return finish(dry, 0.165, -21, rate);
}

/**
 * Renders a hat coming off: a short upward "fwip" and a blip falling from C5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function hatOff(rate) {
  const dry = silence(0.1, rate);
  const fall = glide(noteHz("C5"), noteHz("G4"), 0.05);
  const blip = pluck(oscillator("sine", fall, 0.075, rate), 0.006, rate);
  mixInto(dry, swish(800, 2600, 0.06, 1.2, 0.5, 21, rate), 0, 0.8, rate);
  mixInto(dry, blip, 0.02, 0.8, rate);
  return finish(dry, 0.11, -23, rate);
}

/**
 * Renders glasses going on: two tiny clicks of the arms, then a short E5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function glassesOn(rate) {
  const dry = silence(0.18, rate);
  const rise = glide(noteHz("D5"), noteHz("E5"), 0.02);
  const note = pluck(oscillator("triangle", rise, 0.11, rate), 0.005, rate);
  mixInto(dry, click(2400, 0.012, 22, rate), 0, 0.5, rate);
  mixInto(dry, click(2700, 0.012, 23, rate), 0.035, 0.55, rate);
  mixInto(dry, note, 0.068, 0.8, rate);
  return finish(dry, 0.19, -23.5, rate);
}

/**
 * Renders glasses coming off: one click and a blip falling from E5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function glassesOff(rate) {
  const dry = silence(0.11, rate);
  const fall = glide(noteHz("E5"), noteHz("C5"), 0.05);
  const blip = pluck(oscillator("triangle", fall, 0.08, rate), 0.005, rate);
  mixInto(dry, click(2400, 0.012, 24, rate), 0, 0.5, rate);
  mixInto(dry, blip, 0.02, 0.8, rate);
  return finish(dry, 0.12, -23, rate);
}

/**
 * Renders a thing going around the neck: a rising cloth swish with a D5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function neckOn(rate) {
  const dry = silence(0.175, rate);
  const rise = glide(noteHz("C5"), noteHz("D5"), 0.08);
  const note = swell(oscillator("sine", rise, 0.15, rate), 0.03, 0.08, rate);
  mixInto(dry, swish(600, 2000, 0.16, 1.1, 0.45, 25, rate), 0, 0.9, rate);
  mixInto(dry, note, 0.02, 0.4, rate);
  return finish(dry, 0.185, -23, rate);
}

/**
 * Renders a thing leaving the neck: a shorter swish the other way, with a
 * note falling from D5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function neckOff(rate) {
  const dry = silence(0.11, rate);
  const fall = glide(noteHz("D5"), noteHz("A4"), 0.07);
  const note = swell(oscillator("sine", fall, 0.09, rate), 0.015, 0.05, rate);
  mixInto(dry, swish(2000, 600, 0.1, 1.1, 0.3, 26, rate), 0, 0.9, rate);
  mixInto(dry, note, 0.01, 0.4, rate);
  return finish(dry, 0.12, -23, rate);
}

/**
 * Renders a thing going on the face: a soft "boop" up to A5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function faceOn(rate) {
  const rise = glide(noteHz("E5"), noteHz("A5"), 0.02);
  const boop = oscillator("sine", rise, 0.065, rate);
  const dry = shape(boop, adsr(0.065, 0.006, 0.025, 0.6, 0.03, rate));
  return finish(dry, 0.075, -21, rate);
}

/**
 * Renders a thing leaving the face: a shorter "boop" down from A5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function faceOff(rate) {
  const fall = glide(noteHz("A5"), noteHz("E5"), 0.035);
  const boop = oscillator("sine", fall, 0.045, rate);
  const dry = shape(boop, adsr(0.045, 0.005, 0.02, 0.5, 0.02, rate));
  return finish(dry, 0.055, -21.5, rate);
}

/**
 * Renders a clinger sticking in the fur: a static tick, then a pip up to C6.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function cling(rate) {
  const dry = silence(0.1, rate);
  const pop = highPip(noteHz("A5"), noteHz("C6"), 0.012, 0.08, rate);
  mixInto(dry, click(2800, 0.012, 27, rate), 0, 0.7, rate);
  mixInto(dry, pop, 0.016, 0.8, rate);
  return finish(dry, 0.11, -22, rate);
}

/**
 * Renders a clinger coming out: a static tick, then a pip falling from C6.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function clingOff(rate) {
  const dry = silence(0.08, rate);
  const pop = highPip(noteHz("C6"), noteHz("G5"), 0.04, 0.062, rate);
  mixInto(dry, click(2800, 0.012, 28, rate), 0, 0.7, rate);
  mixInto(dry, pop, 0.014, 0.8, rate);
  return finish(dry, 0.09, -23, rate);
}

/**
 * Renders the fuzzball plopping onto a seat: a thud and a springy wobble
 * that settles on G4.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function seatOn(rate) {
  const dry = silence(0.215, rate);
  const settle = glide(noteHz("E4"), noteHz("G4"), 0.03);
  const bounce = wobble(settle, 0.09, 24, 0.07);
  const spring = oscillator("sine", bounce, 0.19, rate);
  mixInto(spring, oscillator("triangle", bounce, 0.19, rate), 0, 0.5, rate);
  const round = adsr(0.19, 0.01, 0.08, 0.45, 0.09, rate);
  mixInto(
    dry,
    thud(noteHz("E4"), noteHz("C4"), 0.07, 0.3, 31, rate),
    0,
    0.8,
    rate,
  );
  mixInto(dry, shape(spring, round), 0.02, 0.5, rate);
  return finish(dry, 0.225, -21, rate);
}

/**
 * Renders the fuzzball hopping off its seat: a small "bip" falling from G4.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function seatOff(rate) {
  const fall = glide(noteHz("G4"), noteHz("E4"), 0.045);
  const above = glide(noteHz("G5"), noteHz("E5"), 0.045);
  const bip = oscillator("sine", fall, 0.068, rate);
  mixInto(bip, oscillator("triangle", fall, 0.068, rate), 0, 0.5, rate);
  mixInto(bip, oscillator("sine", above, 0.068, rate), 0, 0.3, rate);
  const dry = shape(bip, adsr(0.068, 0.005, 0.02, 0.6, 0.03, rate));
  return finish(dry, 0.08, -20, rate);
}

/**
 * Renders the scene changing: a wide whoosh over a low C4.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function backdrop(rate) {
  const dry = silence(0.3, rate);
  const low = oscillator("triangle", noteHz("C4"), 0.28, rate);
  mixInto(dry, swish(500, 1700, 0.29, 0.6, 0.45, 33, rate), 0, 0.8, rate);
  mixInto(dry, swell(low, 0.09, 0.15, rate), 0.01, 0.45, rate);
  return finish(dry, 0.31, -23, rate);
}

/**
 * Renders a fur cut: two scissor closes and a puff of fluff.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function cut(rate) {
  const dry = silence(0.235, rate);
  mixInto(dry, snip(34, rate), 0, 0.8, rate);
  mixInto(dry, snip(36, rate), 0.09, 0.9, rate);
  mixInto(dry, puff(0.1, 38, rate), 0.135, 0.5, rate);
  return finish(dry, 0.245, -24.5, rate);
}

/**
 * Renders a fur dye: one "bloop" falling from G5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function dye(rate) {
  const dry = bloop(noteHz("G5"), noteHz("G4"), noteHz("D5"), 0.19, rate);
  return finish(dry, 0.2, -21, rate);
}

/**
 * Renders a fur pattern: two bloops, the second higher.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function pattern(rate) {
  const dry = silence(0.235, rate);
  const first = bloop(noteHz("E5"), noteHz("A4"), noteHz("D5"), 0.11, rate);
  const second = bloop(noteHz("A5"), noteHz("D5"), noteHz("G5"), 0.11, rate);
  mixInto(dry, first, 0, 0.9, rate);
  mixInto(dry, second, 0.12, 1, rate);
  return finish(dry, 0.245, -22, rate);
}

/**
 * Renders static rising to Soft, ending on C5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function charge1(rate) {
  const dry = chargeUp(noteHz("G4"), noteHz("C5"), 0.26, 5, 41, rate);
  return finish(dry, 0.27, -22, rate);
}

/**
 * Renders static rising to Fluffy, ending on E5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function charge2(rate) {
  const dry = chargeUp(noteHz("C5"), noteHz("E5"), 0.29, 7, 42, rate);
  return finish(dry, 0.3, -22.3, rate);
}

/**
 * Renders static rising to Frizzy, ending on G5 with a fizz.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function charge3(rate) {
  const dry = chargeUp(noteHz("E5"), noteHz("G5"), 0.33, 9, 43, rate);
  const fizz = swell(crackle(0.16, 45, 1, 44, rate), 0.03, 0.1, rate);
  mixInto(dry, fizz, 0.16, 0.45, rate);
  return finish(dry, 0.34, -22.3, rate);
}

/**
 * Renders the charge going down one level: a smoothing "shh" over a note
 * falling from E5 to C5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function calm(rate) {
  const dry = silence(0.25, rate);
  const fall = glide(noteHz("E5"), noteHz("C5"), 0.16);
  const note = swell(oscillator("sine", fall, 0.22, rate), 0.03, 0.14, rate);
  mixInto(dry, swish(2600, 1100, 0.24, 0.9, 0.25, 45, rate), 0, 1, rate);
  mixInto(dry, note, 0.01, 0.4, rate);
  return finish(dry, 0.26, -24, rate);
}

/**
 * Renders a finger held on the fuzzball: a hum rising from 180 Hz to C5 as
 * the crackle grows denser, with no ending of its own.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function charging(rate) {
  const seconds = 1.4;
  const rise = glide(180, noteHz("C5"), seconds);
  const buzz = oscillator("square", rise, seconds, rate);
  const hum = biquad(buzz, "low", glide(700, 2000, seconds), 0.8, rate);
  const dry = gain(shape(hum, ramp(seconds, 0.35, 1, rate)), 0.5);
  const sparks = crackle(seconds, 90, 2.4, 46, rate);
  mixInto(dry, shape(sparks, ramp(seconds, 0.4, 1, rate)), 0, 1, rate);
  return finish(fade(dry, 0.03, 0, rate), seconds, -24.5, rate);
}

/**
 * Renders one tiny static tick.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function spark(rate) {
  const dry = silence(0.03, rate);
  mixInto(dry, click(2800, 0.009, 47, rate), 0.003, 1, rate);
  mixInto(dry, click(2400, 0.007, 48, rate), 0.013, 0.4, rate);
  return finish(dry, 0.04, -32, rate);
}

/**
 * Renders the fuzzball landing a small hop: one soft pat.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function hop(rate) {
  return finish(pat(noteHz("E4"), 49, rate), 0.06, -20, rate);
}

/**
 * Renders a wish granted: one soft bell note with a tail.
 *
 * @param {string} note
 * @param {number} rmsDb
 * @param {number} rate
 * @returns {Float32Array}
 */
function wish(note, rmsDb, rate) {
  const dry = fade(softBell(noteHz(note), 0.59, rate), 0, 0.25, rate);
  return finish(dry, 0.6, rmsDb, rate, 1.4);
}

/**
 * Renders the 1st wish granted, on C5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function wish1(rate) {
  return wish("C5", -21.5, rate);
}

/**
 * Renders the 2nd wish granted, on E5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function wish2(rate) {
  return wish("E5", -22, rate);
}

/**
 * Renders the 3rd wish granted, on G5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function wish3(rate) {
  return wish("G5", -22.5, rate);
}

/**
 * Renders a granted wish undone: two soft notes falling from G4 to E4.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function wishOff(rate) {
  const dry = silence(0.155, rate);
  mixInto(dry, pip(noteHz("G4"), 0.08, rate), 0, 1, rate);
  mixInto(dry, pip(noteHz("E4"), 0.08, rate), 0.072, 0.9, rate);
  return finish(dry, 0.165, -21.5, rate);
}

/**
 * Renders the fuzzball not liking a thing: two low muted bumps, A3 then G3.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function dislike(rate) {
  const dry = silence(0.185, rate);
  mixInto(dry, bump(noteHz("A3"), 0.09, rate), 0, 1, rate);
  mixInto(dry, bump(noteHz("G3"), 0.09, rate), 0.094, 0.95, rate);
  return finish(dry, 0.19, -22, rate, 0.6);
}

/**
 * Renders all 3 wishes granted: a quick run up C5, E5, G5 and C6 with a
 * little shimmer.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function perfect(rate) {
  const dry = silence(0.62, rate);
  const run = ["C5", "E5", "G5"];
  for (let i = 0; i < run.length; i++) {
    mixInto(dry, softBell(noteHz(run[i]), 0.45, rate), 0.07 * i, 0.75, rate);
  }
  mixInto(dry, highBell(noteHz("C6"), 0.4, rate), 0.21, 0.9, rate);
  const glint = oscillator("sine", noteHz("G6"), 0.36, rate);
  mixInto(glint, oscillator("sine", noteHz("C7"), 0.36, rate), 0, 0.7, rate);
  const shimmer = tremolo(swell(glint, 0.06, 0.25, rate), 0.8, 17, rate);
  mixInto(dry, shimmer, 0.24, 0.1, rate);
  return finish(fade(dry, 0, 0.2, rate), 0.62, -17, rate, 1.4);
}

/**
 * Renders a request arriving: a shop-door bell, G5 then E5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function doorBell(rate) {
  const dry = silence(0.7, rate);
  const first = bell(noteHz("G5"), 0.6, DOOR_BELL, 0.003, rate);
  const second = bell(noteHz("E5"), 0.44, DOOR_BELL, 0.003, rate);
  mixInto(dry, first, 0, 1, rate);
  mixInto(dry, second, 0.26, 0.85, rate);
  return finish(fade(dry, 0, 0.2, rate), 0.7, -21.5, rate, 1.4);
}

/**
 * Renders the fuzzball hopping in: three soft pats, each quicker and quieter.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function hello(rate) {
  const dry = silence(0.39, rate);
  mixInto(dry, pat(noteHz("E4"), 51, rate), 0, 1, rate);
  mixInto(dry, pat(noteHz("G4"), 52, rate), 0.15, 0.8, rate);
  mixInto(dry, pat(noteHz("A4"), 53, rate), 0.26, 0.62, rate);
  return finish(dry, 0.4, -24.8, rate);
}

/**
 * Renders the look shown off: a flutter of soft ticks, then a C major chord
 * of bells with a puff of fluff.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function taDa(rate) {
  const dry = silence(0.92, rate);
  for (let i = 0; i < 13; i++) {
    const flick = tick(
      noteHz(i % 2 === 0 ? "G5" : "A5"),
      0.02,
      0.6,
      60 + i,
      rate,
    );
    mixInto(dry, flick, 0.022 * i, 0.4 + 0.04 * i, rate);
  }
  const chord = ["C5", "E5", "G5"];
  for (let i = 0; i < chord.length; i++) {
    const ring = bell(noteHz(chord[i]), 0.6, RINGING_BELL, 0.005, rate);
    mixInto(dry, ring, 0.3 + 0.008 * i, 0.6, rate);
  }
  mixInto(dry, highBell(noteHz("C6"), 0.55, rate), 0.324, 0.35, rate);
  mixInto(dry, puff(0.16, 59, rate), 0.3, 0.35, rate);
  return finish(fade(dry, 0, 0.2, rate), 0.92, -16, rate, 1.4);
}

/**
 * Renders a star lighting: one high bell note.
 *
 * @param {string} note
 * @param {number} rmsDb
 * @param {number} rate
 * @returns {Float32Array}
 */
function star(note, rmsDb, rate) {
  const dry = fade(highBell(noteHz(note), 0.29, rate), 0, 0.12, rate);
  return finish(dry, 0.3, rmsDb, rate, 1.4);
}

/**
 * Renders the 1st star lighting, on C6.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function star1(rate) {
  return star("C6", -19, rate);
}

/**
 * Renders the 2nd star lighting, on E6.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function star2(rate) {
  return star("E6", -18.5, rate);
}

/**
 * Renders the 3rd star lighting, on G6.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function star3(rate) {
  return star("G6", -18, rate);
}

/**
 * Renders a star not earned: a dull, soft "tup".
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function noStar(rate) {
  const dry = thud(noteHz("G4"), noteHz("C4"), 0.07, 0.25, 54, rate);
  return finish(dry, 0.08, -21.5, rate, 0.5);
}

/**
 * Renders a thank-you gift opening: a rustle of paper, then G5, C6 and E6.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function gift(rate) {
  const dry = silence(0.7, rate);
  const crinkle = swell(crackle(0.32, 38, 1, 55, rate), 0.05, 0.1, rate);
  const sheet = swish(1600, 2400, 0.32, 0.8, 0.4, 56, rate);
  mixInto(dry, crinkle, 0, 0.9, rate);
  mixInto(dry, tremolo(sheet, 0.7, 23, rate), 0, 0.35, rate);
  mixInto(dry, softBell(noteHz("G5"), 0.3, rate), 0.34, 0.7, rate);
  mixInto(dry, highBell(noteHz("C6"), 0.26, rate), 0.43, 0.8, rate);
  mixInto(dry, highBell(noteHz("E6"), 0.18, rate), 0.52, 0.9, rate);
  return finish(fade(dry, 0, 0.15, rate), 0.7, -18, rate, 1.3);
}

/**
 * Renders the fuzzball hopping off: three pats, each lower.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function goodbye(rate) {
  const dry = silence(0.39, rate);
  mixInto(dry, pat(noteHz("A4"), 57, rate), 0, 1, rate);
  mixInto(dry, pat(noteHz("G4"), 58, rate), 0.14, 0.8, rate);
  mixInto(dry, pat(noteHz("E4"), 59, rate), 0.28, 0.6, rate);
  return finish(dry, 0.4, -24.8, rate);
}

/**
 * Renders the camera: a two-part mechanical click from short noise bursts.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function shutter(rate) {
  const dry = silence(0.11, rate);
  mixInto(dry, click(2000, 0.03, 71, rate), 0, 0.8, rate);
  mixInto(dry, click(900, 0.035, 72, rate), 0.002, 0.7, rate);
  mixInto(dry, thump(noteHz("E5"), noteHz("A4"), 0.03, rate), 0.002, 0.5, rate);
  mixInto(dry, click(1500, 0.04, 73, rate), 0.05, 1, rate);
  mixInto(dry, click(650, 0.045, 74, rate), 0.052, 0.8, rate);
  mixInto(dry, thump(noteHz("C5"), noteHz("E4"), 0.04, rate), 0.052, 0.5, rate);
  return finish(dry, 0.12, -22, rate, 0.8);
}

/**
 * Renders the picture sliding out: a soft whirr.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function print(rate) {
  const seconds = 0.21;
  const turn = glide(noteHz("G3"), noteHz("A3"), seconds);
  const buzz = oscillator("square", turn, seconds, rate);
  const band = biquad(buzz, "band", 880, 1.2, rate);
  const motor = normalize(biquad(band, "high", 420, 0.7, rate));
  const dry = tremolo(motor, 0.6, 31, rate);
  mixInto(dry, swish(1000, 1400, seconds, 0.8, 0.3, 75, rate), 0, 0.35, rate);
  return finish(swell(dry, 0.03, 0.06, rate), 0.22, -23, rate);
}

/**
 * Renders a look kept in the album: a soft stamp with a short C6.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function save(rate) {
  const dry = silence(0.19, rate);
  mixInto(
    dry,
    thud(noteHz("G4"), noteHz("C4"), 0.08, 0.45, 76, rate),
    0,
    1,
    rate,
  );
  mixInto(dry, highBell(noteHz("C6"), 0.14, rate), 0.045, 0.38, rate);
  return finish(fade(dry, 0, 0.06, rate), 0.2, -21, rate);
}

/**
 * Renders a look removed: a soft falling whoosh.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function remove(rate) {
  const whoosh = swish(1800, 450, 0.23, 0.9, 0.2, 77, rate);
  return finish(whoosh, 0.24, -24, rate);
}

/**
 * Renders Surprise me: 5 fast pips up the pentatonic and a puff of fluff.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function surprise(rate) {
  const dry = silence(0.4, rate);
  const climb = ["C5", "D5", "E5", "G5", "A5"];
  for (let i = 0; i < climb.length; i++) {
    const step = pip(noteHz(climb[i]), 0.07, rate);
    mixInto(dry, step, 0.045 * i, 0.7 + 0.06 * i, rate);
  }
  mixInto(dry, puff(0.16, 78, rate), 0.23, 0.5, rate);
  return finish(dry, 0.41, -21, rate);
}

/**
 * Renders the house opening: G4, C5 and E5 rising, like a music box muffled
 * in felt.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function house(rate) {
  const dry = silence(0.56, rate);
  const rise = ["G4", "C5", "E5"];
  for (let i = 0; i < rise.length; i++) {
    const hz = noteHz(rise[i]);
    mixInto(dry, softBell(hz, 0.3, rate), 0.13 * i, 0.8 + 0.1 * i, rate);
    mixInto(dry, tick(hz, 0.02, 0.7, 80 + i, rate), 0.13 * i, 0.25, rate);
  }
  const muffled = biquad(dry, "low", 1600, 0.7, rate);
  return finish(fade(muffled, 0, 0.2, rate), 0.57, -20.3, rate, 1.4);
}

/**
 * Renders a room entered: a low wooden knock and the soft swing of a door.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function door(rate) {
  const dry = silence(0.21, rate);
  mixInto(dry, wood(noteHz("C4"), 0.1, 83, rate), 0, 0.9, rate);
  mixInto(dry, swish(350, 800, 0.15, 0.9, 0.4, 84, rate), 0.05, 0.6, rate);
  return finish(dry, 0.22, -22, rate);
}

/**
 * Renders the walls changing: a roller's swish that rises a little and ends
 * on a faint C5 pat.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function paint(rate) {
  const dry = silence(0.26, rate);
  mixInto(dry, swish(600, 1150, 0.2, 1.2, 0.4, 85, rate), 0, 0.9, rate);
  mixInto(dry, pat(noteHz("C5"), 86, rate), 0.2, 0.3, rate);
  return finish(dry, 0.27, -24.8, rate);
}

/**
 * Renders the floor changing: 3 quick wooden pats falling in pitch, like
 * boards laid down.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function floorOn(rate) {
  const dry = silence(0.24, rate);
  const boards = ["G4", "E4", "C4"];
  for (let i = 0; i < boards.length; i++) {
    const board = wood(noteHz(boards[i]), 0.1, 87 + i, rate);
    mixInto(dry, board, 0.07 * i, 1 - 0.1 * i, rate);
  }
  return finish(dry, 0.25, -22, rate);
}

/**
 * Renders a rug rolled out: a low flump, noise that opens, and a soft pat on
 * G4.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function rugOn(rate) {
  const dry = silence(0.28, rate);
  const flump = thud(noteHz("E4"), noteHz("C4"), 0.07, 0.4, 90, rate);
  mixInto(dry, flump, 0, 0.8, rate);
  mixInto(dry, swish(450, 1400, 0.17, 0.8, 0.6, 91, rate), 0.04, 0.7, rate);
  mixInto(dry, pat(noteHz("G4"), 92, rate), 0.215, 0.7, rate);
  return finish(dry, 0.29, -24.5, rate);
}

/**
 * Renders a rug rolled up: noise that closes, then a soft pat on E4.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function rugOff(rate) {
  const dry = silence(0.15, rate);
  mixInto(dry, swish(1400, 450, 0.1, 0.8, 0.3, 93, rate), 0, 0.7, rate);
  mixInto(dry, pat(noteHz("E4"), 94, rate), 0.085, 0.7, rate);
  return finish(dry, 0.16, -24.9, rate);
}

/**
 * Renders a window going in: a curtain's swish and a tiny glassy tick on E5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function windowOn(rate) {
  const dry = silence(0.19, rate);
  const tink = pluck(softBell(noteHz("E5"), 0.09, rate), 0.003, rate);
  mixInto(dry, swish(700, 1700, 0.12, 1, 0.45, 95, rate), 0, 0.7, rate);
  mixInto(dry, tink, 0.095, 0.6, rate);
  return finish(dry, 0.2, -24.8, rate);
}

/**
 * Renders a thing hung on the wall: a small tap and a short wooden ring on
 * D5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function hang(rate) {
  const dry = silence(0.155, rate);
  mixInto(dry, tick(noteHz("A4"), 0.025, 0.7, 96, rate), 0, 0.5, rate);
  mixInto(dry, wood(noteHz("D5"), 0.12, 97, rate), 0.03, 0.9, rate);
  return finish(dry, 0.165, -23, rate);
}

/**
 * Renders a thing hung from the ceiling: 3 very soft ticks of a chain, into
 * a soft bell on A5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function aboveOn(rate) {
  const dry = silence(0.25, rate);
  const links = [0, 0.028, 0.052];
  for (let i = 0; i < links.length; i++) {
    const link = click(2400 + 300 * i, 0.012, 98 + i, rate);
    mixInto(dry, link, links[i], 0.22, rate);
  }
  mixInto(dry, highBell(noteHz("A5"), 0.17, rate), 0.075, 0.9, rate);
  return finish(fade(dry, 0, 0.08, rate), 0.26, -24.8, rate, 1.2);
}

/**
 * Renders furniture set down: a padded thump on C4 with a tiny wooden creak
 * after it.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function place(rate) {
  const dry = silence(0.2, rate);
  const strain = glide(noteHz("E4"), noteHz("G4"), 0.05);
  const rub = oscillator("square", strain, 0.06, rate);
  const narrow = swell(biquad(rub, "band", 1000, 2, rate), 0.01, 0.03, rate);
  const creak = normalize(tremolo(narrow, 0.9, 70, rate));
  const pad = thud(noteHz("G4"), noteHz("C4"), 0.09, 0.35, 101, rate);
  mixInto(dry, pad, 0, 1, rate);
  mixInto(dry, creak, 0.11, 0.12, rate);
  return finish(dry, 0.21, -21.7, rate);
}

/**
 * Renders a thing taken out of the room: a soft lift on a note falling from
 * G4 to C4.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function placeOff(rate) {
  const fall = glide(noteHz("G4"), noteHz("C4"), 0.07);
  const above = glide(noteHz("G5"), noteHz("C5"), 0.07);
  const note = oscillator("sine", fall, 0.1, rate);
  mixInto(note, oscillator("triangle", fall, 0.1, rate), 0, 0.5, rate);
  mixInto(note, oscillator("sine", above, 0.1, rate), 0, 0.3, rate);
  const dry = swell(note, 0.008, 0.07, rate);
  mixInto(dry, tick(noteHz("G4"), 0.02, 0.8, 102, rate), 0, 0.25, rate);
  return finish(dry, 0.12, -23, rate);
}

/**
 * Renders the loom weaving a gift: two wooden clacks with a shuttle's swish
 * between them, then C5, E5 and G5 rising on the bell.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function loom(rate) {
  const dry = silence(0.72, rate);
  mixInto(dry, weaving(rate), 0, 1, rate);
  const weave = ["C5", "E5", "G5"];
  for (let i = 0; i < weave.length; i++) {
    const start = 0.32 + 0.09 * i;
    const note = softBell(noteHz(weave[i]), 0.72 - start, rate);
    mixInto(dry, note, start, 0.7 + 0.05 * i, rate);
  }
  return finish(fade(dry, 0, 0.18, rate), 0.73, -21.5, rate, 1.3);
}

/**
 * Renders a cloth thing answering a tap: a swish there and a swish back.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerSwish(rate) {
  const dry = silence(0.27, rate);
  mixInto(dry, swish(600, 1500, 0.14, 1, 0.5, 110, rate), 0, 0.8, rate);
  mixInto(dry, swish(1400, 700, 0.14, 1, 0.35, 111, rate), 0.12, 0.7, rate);
  return finish(dry, 0.28, -29.3, rate);
}

/**
 * Renders a glass or china thing answering a tap: one soft tap on G5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerTink(rate) {
  const dry = silence(0.21, rate);
  mixInto(dry, click(2200, 0.01, 112, rate), 0, 0.3, rate);
  mixInto(dry, glass(noteHz("G5"), 0.2, rate), 0.004, 0.9, rate);
  return finish(dry, 0.22, -27.6, rate);
}

/**
 * Renders a chandelier answering a tap: 5 tiny glassy ticks falling from C6
 * to D5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerTinkle(rate) {
  const dry = silence(0.32, rate);
  const drops = ["C6", "A5", "G5", "E5", "D5"];
  const starts = [0, 0.045, 0.1, 0.145, 0.21];
  for (let i = 0; i < drops.length; i++) {
    const drop = glass(noteHz(drops[i]), 0.11, rate);
    mixInto(dry, drop, starts[i], 0.9 - 0.08 * i, rate);
  }
  return finish(dry, 0.33, -29.1, rate);
}

/**
 * Renders a starry thing answering a tap: D6, G6 and A6, very soft, like
 * stars coming out.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerTwinkle(rate) {
  const dry = silence(0.41, rate);
  const stars = ["D6", "G6", "A6"];
  const starts = [0, 0.1, 0.19];
  for (let i = 0; i < stars.length; i++) {
    const glint = highBell(noteHz(stars[i]), 0.22, rate);
    mixInto(dry, fade(glint, 0.006, 0.12, rate), starts[i], 0.8, rate);
  }
  return finish(dry, 0.42, -31, rate, 1.4);
}

/**
 * Renders a clock answering a tap: a tick, a tock, then one small chime on
 * G5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerTick(rate) {
  const dry = silence(0.42, rate);
  mixInto(dry, wood(noteHz("E5"), 0.05, 113, rate), 0, 0.6, rate);
  mixInto(dry, wood(noteHz("C5"), 0.06, 114, rate), 0.11, 0.7, rate);
  mixInto(dry, softBell(noteHz("G5"), 0.2, rate), 0.22, 0.6, rate);
  return finish(fade(dry, 0, 0.12, rate), 0.43, -29.2, rate, 1.2);
}

/**
 * Renders a creaky wooden thing answering a tap: one low creak there and one
 * back.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerCreak(rate) {
  const dry = silence(0.34, rate);
  mixInto(dry, creak(noteHz("C4"), noteHz("E4"), 0.14, rate), 0, 1, rate);
  mixInto(dry, creak(noteHz("E4"), noteHz("C4"), 0.14, rate), 0.19, 0.85, rate);
  return finish(dry, 0.35, -26.7, rate);
}

/**
 * Renders a padded thing answering a tap: a soft thud and a slow bounce that
 * settles on E4.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerBoing(rate) {
  const dry = silence(0.3, rate);
  const settle = glide(noteHz("C4"), noteHz("E4"), 0.04);
  const bounce = wobble(settle, 0.14, 13, 0.09);
  const spring = oscillator("sine", bounce, 0.27, rate);
  mixInto(spring, oscillator("triangle", bounce, 0.27, rate), 0, 0.5, rate);
  const round = adsr(0.27, 0.012, 0.1, 0.45, 0.13, rate);
  const pad = thud(noteHz("E4"), noteHz("C4"), 0.06, 0.4, 115, rate);
  mixInto(dry, pad, 0, 0.7, rate);
  mixInto(dry, shape(spring, round), 0.015, 0.55, rate);
  return finish(dry, 0.31, -23.5, rate);
}

/**
 * Renders a plant answering a tap: leaves brushed.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerRustle(rate) {
  const dry = silence(0.29, rate);
  const leaves = swell(crackle(0.28, 30, 1, 116, rate), 0.05, 0.12, rate);
  const brush = swish(1100, 1700, 0.28, 0.9, 0.4, 117, rate);
  mixInto(dry, leaves, 0, 0.6, rate);
  mixInto(dry, tremolo(brush, 0.8, 19, rate), 0, 0.6, rate);
  return finish(dry, 0.3, -30.4, rate);
}

/**
 * Renders a lamp answering a tap: its switch, then a warm tone that blooms
 * on C5 as if light came on.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerClick(rate) {
  const dry = silence(0.35, rate);
  const rise = glide(noteHz("A4"), noteHz("C5"), 0.08);
  const glow = oscillator("sine", rise, 0.3, rate);
  mixInto(glow, oscillator("triangle", rise, 0.3, rate), 0, 0.3, rate);
  mixInto(dry, click(1600, 0.014, 118, rate), 0, 0.5, rate);
  mixInto(dry, thump(noteHz("G4"), noteHz("E4"), 0.03, rate), 0.002, 0.3, rate);
  mixInto(dry, swell(glow, 0.07, 0.17, rate), 0.04, 0.6, rate);
  return finish(dry, 0.36, -27.4, rate);
}

/**
 * Renders a bathtub answering a tap: a small splash and 2 bubbles.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerSplash(rate) {
  const dry = silence(0.34, rate);
  const first = bloop(noteHz("E5"), noteHz("A4"), noteHz("E5"), 0.08, rate);
  const second = bloop(noteHz("G5"), noteHz("C5"), noteHz("G5"), 0.08, rate);
  mixInto(dry, swish(2000, 800, 0.13, 0.8, 0.12, 119, rate), 0, 0.9, rate);
  mixInto(dry, first, 0.15, 0.5, rate);
  mixInto(dry, second, 0.25, 0.45, rate);
  return finish(dry, 0.35, -27.5, rate);
}

/**
 * Renders a stove answering a tap: a kettle's short breathy whistle, rising
 * from E5 to A5.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerWhistle(rate) {
  const seconds = 0.3;
  const rise = glide(noteHz("E5"), noteHz("A5"), 0.09);
  const tone = swell(oscillator("sine", rise, seconds, rate), 0.06, 0.12, rate);
  const dry = gain(tremolo(tone, 0.25, 27, rate), 0.7);
  mixInto(dry, swish(1300, 2200, seconds, 1.5, 0.3, 120, rate), 0, 0.35, rate);
  return finish(dry, 0.32, -29.4, rate);
}

/**
 * Renders a loom answering a tap: one pass of the loom, without its bells.
 *
 * @param {number} rate
 * @returns {Float32Array}
 */
function answerClack(rate) {
  return finish(weaving(rate), 0.32, -25.4, rate);
}

/** @type {Record<string, Sound>} */
export const SOUNDS = {
  tab: { line: "Changing shelf", make: tab },
  button: { line: "A button on a card", make: button },
  page: { line: "A shelf's next page", make: page },
  undo: { line: "Undo", make: undo },
  restart: { line: "Everything comes off", make: restart },
  lift: { line: "Picking a thing up to drag it", make: lift },
  miss: { line: "A dragged thing let go away from the fuzzball", make: miss },
  "hat-on": { line: "A hat goes on", make: hatOn },
  "hat-off": { line: "A hat comes off", make: hatOff },
  "glasses-on": { line: "Glasses go on", make: glassesOn },
  "glasses-off": { line: "Glasses come off", make: glassesOff },
  "neck-on": { line: "A thing goes around the neck", make: neckOn },
  "neck-off": { line: "A thing leaves the neck", make: neckOff },
  "face-on": { line: "A thing goes on the face", make: faceOn },
  "face-off": { line: "A thing leaves the face", make: faceOff },
  cling: { line: "A clinger sticks in the fur", make: cling },
  "cling-off": { line: "A clinger comes out of the fur", make: clingOff },
  "seat-on": { line: "The fuzzball plops onto a seat", make: seatOn },
  "seat-off": { line: "The fuzzball hops off its seat", make: seatOff },
  backdrop: { line: "The scene changes", make: backdrop },
  cut: { line: "The fur is cut", make: cut },
  dye: { line: "The fur is dyed", make: dye },
  pattern: { line: "The fur gets a pattern", make: pattern },
  "charge-1": { line: "Static rises to Soft", make: charge1 },
  "charge-2": { line: "Static rises to Fluffy", make: charge2 },
  "charge-3": { line: "Static rises to Frizzy", make: charge3 },
  calm: { line: "The charge goes down one level", make: calm },
  charging: { line: "A finger is held on the fuzzball", make: charging },
  spark: { line: "An idle spark", make: spark },
  hop: { line: "The fuzzball lands a small hop", make: hop },
  "wish-1": { line: "The 1st wish is granted", make: wish1 },
  "wish-2": { line: "The 2nd wish is granted", make: wish2 },
  "wish-3": { line: "The 3rd wish is granted", make: wish3 },
  "wish-off": { line: "A granted wish is undone", make: wishOff },
  dislike: { line: "The fuzzball does not like a thing", make: dislike },
  perfect: { line: "All 3 wishes are granted", make: perfect },
  bell: { line: "A request arrives", make: doorBell },
  hello: { line: "The fuzzball hops in", make: hello },
  "ta-da": { line: "The look is shown off", make: taDa },
  "star-1": { line: "The 1st star lights", make: star1 },
  "star-2": { line: "The 2nd star lights", make: star2 },
  "star-3": { line: "The 3rd star lights", make: star3 },
  "no-star": { line: "A star is not earned", make: noStar },
  gift: { line: "A thank-you gift opens", make: gift },
  goodbye: { line: "The fuzzball hops off", make: goodbye },
  shutter: { line: "A picture is taken", make: shutter },
  print: { line: "The picture slides out", make: print },
  save: { line: "A look is kept in the album", make: save },
  delete: { line: "A look is removed", make: remove },
  surprise: { line: "Surprise me is pressed", make: surprise },
  house: { line: "The house opens", make: house },
  door: { line: "A room is entered", make: door },
  paint: { line: "The walls change", make: paint },
  "floor-on": { line: "The floor changes", make: floorOn },
  "rug-on": { line: "A rug is rolled out", make: rugOn },
  "rug-off": { line: "A rug is rolled up", make: rugOff },
  "window-on": { line: "A window goes in", make: windowOn },
  hang: { line: "A thing is hung on the wall", make: hang },
  "above-on": { line: "A thing is hung from the ceiling", make: aboveOn },
  place: { line: "Furniture is set down", make: place },
  "place-off": { line: "A thing is taken out of the room", make: placeOff },
  loom: { line: "The loom weaves a gift", make: loom },
  "answer-swish": { line: "A cloth thing is tapped", make: answerSwish },
  "answer-tink": { line: "A glass or china thing is tapped", make: answerTink },
  "answer-tinkle": { line: "A chandelier is tapped", make: answerTinkle },
  "answer-twinkle": { line: "A starry thing is tapped", make: answerTwinkle },
  "answer-tick": { line: "A clock is tapped", make: answerTick },
  "answer-creak": {
    line: "A creaky wooden thing is tapped",
    make: answerCreak,
  },
  "answer-boing": { line: "A padded thing is tapped", make: answerBoing },
  "answer-rustle": { line: "A plant is tapped", make: answerRustle },
  "answer-click": { line: "A lamp is tapped", make: answerClick },
  "answer-splash": { line: "A bathtub is tapped", make: answerSplash },
  "answer-whistle": { line: "A stove is tapped", make: answerWhistle },
  "answer-clack": { line: "A loom is tapped", make: answerClack },
};

/** The sounds' names, in the order the game's design lists them. */
export const SOUND_NAMES = Object.keys(SOUNDS);

/**
 * Renders one sound.
 *
 * @param {string} name
 * @param {number} [rate]
 * @returns {Float32Array}
 * @throws {Error} When no sound has the name.
 */
export function render(name, rate = RATE) {
  if (!Object.hasOwn(SOUNDS, name)) {
    throw new Error(`Unknown sound: ${name}`);
  }
  return SOUNDS[name].make(rate);
}
