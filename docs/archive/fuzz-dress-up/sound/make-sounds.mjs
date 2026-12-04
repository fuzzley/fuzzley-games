/**
 * Renders the sounds of Liana's House of Loom to disk from scratch: a WAV file each,
 * the sprite, the reels, the draft music loop, the measures and one picture
 * of them all.
 */

import { execFile } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { renderLoop } from "./music.mjs";
import { SOUND_NAMES, render } from "./sounds.mjs";
import {
  RATE,
  amplitude,
  decibels,
  fade,
  gain,
  mixInto,
  peak,
  repitch,
  resize,
  rms,
  silence,
  softLimit,
} from "./synth.mjs";

/**
 * What one sound measures.
 *
 * @typedef {object} Measure
 * @property {number} ms
 * @property {number} peakDb
 * @property {number} rmsDb Taken over the sound's whole length.
 * @property {number} centroid The power spectrum's mean frequency, in hertz.
 * @property {number} mid The share of energy from 250 to 900 Hz.
 * @property {number} high The share of energy above 6 kHz.
 * @property {number} top The share of energy above 5 kHz.
 * @property {number} loudDb The A-weighted energy of the loudest 200 ms, in
 *   dB, which stands in for how loud the sound is heard.
 */

/**
 * One sound placed in a reel: seconds in, the sound's name, and semitones to
 * raise it by.
 *
 * @typedef {[number, string, number?]} Step
 */

const sharp = createRequire(new URL("../../../../frontend/", import.meta.url))(
  "sharp",
);
const run = promisify(execFile);
const HERE = fileURLToPath(new URL(".", import.meta.url));

const GAP = 0.12;
const AAC_FRAME = 1024;
const PEAK_LIMIT_DB = -3;
const MID_FLOOR = 0.45;
const HIGH_CEILING = 0.03;
const COMMON_RMS = [-25, -19.5];
const CELEBRATION_RMS = [-20.5, -15.5];
const FAINT_RMS = [-40, -28];
const ANSWER_RMS = [-32, -21.5];
const ANSWER_PREFIX = "answer-";
const ANSWER_CEILING = "place";
const LOUD_SECONDS = 0.2;
const MUSIC_GAIN = 0.5;
const MUSIC_REEL_SECONDS = 12;

/**
 * Each sound's shortest and longest length in milliseconds, and whether it
 * carries a note and so owes the 250 to 900 Hz band its share.
 *
 * @type {Record<string, [number, number, boolean]>}
 */
const TARGETS = {
  tab: [40, 60, false],
  button: [40, 110, false],
  page: [75, 105, false],
  undo: [100, 140, true],
  restart: [240, 320, false],
  lift: [50, 70, true],
  miss: [85, 115, false],
  "hat-on": [135, 185, true],
  "hat-off": [40, 250, true],
  "glasses-on": [40, 250, true],
  "glasses-off": [40, 250, true],
  "neck-on": [155, 205, true],
  "neck-off": [40, 250, true],
  "face-on": [60, 80, true],
  "face-off": [40, 80, true],
  cling: [40, 250, true],
  "cling-off": [40, 250, true],
  "seat-on": [190, 250, true],
  "seat-off": [40, 250, true],
  backdrop: [255, 345, true],
  cut: [150, 250, false],
  dye: [170, 230, true],
  pattern: [170, 250, true],
  "charge-1": [250, 350, true],
  "charge-2": [250, 350, true],
  "charge-3": [250, 350, true],
  calm: [220, 300, true],
  charging: [1350, 1450, true],
  spark: [20, 60, false],
  hop: [50, 70, false],
  "wish-1": [500, 700, true],
  "wish-2": [500, 700, true],
  "wish-3": [500, 700, true],
  "wish-off": [135, 185, true],
  dislike: [155, 210, true],
  perfect: [510, 690, true],
  bell: [600, 800, true],
  hello: [340, 460, false],
  "ta-da": [770, 1030, true],
  "star-1": [255, 345, true],
  "star-2": [255, 345, true],
  "star-3": [255, 345, true],
  "no-star": [70, 90, false],
  gift: [600, 800, true],
  goodbye: [300, 500, false],
  shutter: [100, 140, false],
  print: [190, 250, false],
  save: [40, 250, true],
  delete: [150, 300, false],
  surprise: [340, 460, true],
  house: [450, 650, true],
  door: [180, 260, false],
  paint: [220, 320, true],
  "floor-on": [200, 300, true],
  "rug-on": [240, 340, true],
  "rug-off": [120, 200, true],
  "window-on": [160, 240, true],
  hang: [130, 200, true],
  "above-on": [200, 300, true],
  place: [170, 250, true],
  "place-off": [90, 150, true],
  loom: [600, 800, true],
  "answer-swish": [100, 450, false],
  "answer-tink": [100, 450, true],
  "answer-tinkle": [100, 450, true],
  "answer-twinkle": [100, 450, true],
  "answer-tick": [100, 450, true],
  "answer-creak": [100, 450, false],
  "answer-boing": [100, 450, true],
  "answer-rustle": [100, 450, false],
  "answer-click": [100, 450, true],
  "answer-splash": [100, 450, false],
  "answer-whistle": [100, 450, true],
  "answer-clack": [100, 450, false],
};

/** The rare sounds allowed to be the loudest. */
const CELEBRATIONS = ["perfect", "ta-da", "star-1", "star-2", "star-3", "gift"];

/** The sounds meant to be barely there. */
const FAINT = ["spark"];

/** Each slot's sound for a thing put on, and for the same thing taken off. */
const PAIRS = [
  ["hat-on", "hat-off"],
  ["glasses-on", "glasses-off"],
  ["neck-on", "neck-off"],
  ["face-on", "face-off"],
  ["cling", "cling-off"],
  ["seat-on", "seat-off"],
  ["rug-on", "rug-off"],
  ["place", "place-off"],
];

/**
 * The sheet's groups, in the order of the sounds: a title and a count.
 *
 * @type {Array<[string, number]>}
 */
const GROUPS = [
  ["Interface", 7],
  ["Wearing", 13],
  ["Fur", 9],
  ["Reactions and wishes", 7],
  ["Requests", 9],
  ["Picture and looks", 5],
  ["The house", 12],
  ["Room answers", 12],
];

/** @type {Record<string, Step[]>} */
const REELS = {
  "getting-dressed": [
    [0.3, "lift"],
    [0.8, "hat-on"],
    [1.6, "glasses-on"],
    [2.4, "neck-on"],
    [3.2, "cling"],
    [3.6, "cling", 2],
    [4.0, "cling", 4],
    [4.8, "seat-on"],
  ],
  "the-fur": [
    [0.3, "cut"],
    [1.1, "dye"],
    [1.9, "pattern"],
    [2.9, "charge-1"],
    [3.6, "charge-2"],
    [4.3, "charge-3"],
    [5.3, "calm"],
    [5.9, "calm"],
    [6.5, "calm"],
  ],
  "hold-to-charge": [
    [0.3, "charging"],
    [0.72, "charge-1"],
    [1.14, "charge-2"],
    [1.56, "charge-3"],
    [2.5, "spark"],
    [2.95, "spark"],
    [3.15, "spark"],
    [3.8, "spark"],
    [4.4, "spark"],
  ],
  "a-request": [
    [0.2, "bell"],
    [1.0, "hello"],
    [1.8, "hat-on"],
    [1.92, "wish-1"],
    [2.8, "neck-on"],
    [2.92, "wish-2"],
    [3.8, "face-on"],
    [3.9, "dislike"],
    [4.5, "face-off"],
    [5.2, "cling"],
    [5.3, "wish-3"],
    [5.75, "perfect"],
    [6.7, "ta-da"],
    [7.75, "star-1"],
    [8.1, "star-2"],
    [8.45, "star-3"],
    [9.2, "gift"],
    [10.3, "goodbye"],
  ],
  "a-picture": [
    [0.4, "backdrop"],
    [1.7, "shutter"],
    [2.05, "print"],
    [3.4, "save"],
  ],
  "surprise-and-undo": [
    [0.3, "surprise"],
    [1.4, "undo"],
    [2.1, "undo"],
    [3.3, "restart"],
  ],
  "on-and-off": [
    [0.3, "hat-on"],
    [0.9, "hat-off"],
    [1.7, "glasses-on"],
    [2.3, "glasses-off"],
    [3.1, "neck-on"],
    [3.7, "neck-off"],
    [4.5, "face-on"],
    [5.0, "face-off"],
    [5.8, "cling"],
    [6.3, "cling-off"],
    [7.1, "seat-on"],
    [7.7, "seat-off"],
  ],
  "decorating-a-room": [
    [0.3, "door"],
    [1.1, "paint"],
    [1.9, "floor-on"],
    [2.7, "rug-on"],
    [3.6, "window-on"],
    [4.4, "hang"],
    [5.1, "place"],
    [5.7, "place", 2],
    [6.5, "above-on"],
    [7.5, "loom"],
    [8.3, "gift"],
  ],
  "a-room-answers": [
    [0.3, "answer-click"],
    [1.05, "answer-swish"],
    [1.8, "answer-tink"],
    [2.5, "answer-rustle"],
    [3.25, "answer-creak"],
    [4.0, "answer-boing"],
    [4.75, "answer-tick"],
    [5.6, "answer-tinkle"],
    [6.35, "answer-twinkle"],
    [7.2, "answer-splash"],
    [7.95, "answer-whistle"],
    [8.7, "answer-clack"],
  ],
  "the-wish-ladder": [
    [0.3, "wish-1"],
    [1.1, "wish-2"],
    [1.9, "wish-3"],
    [2.35, "perfect"],
    [3.5, "wish-off"],
  ],
};

/**
 * The wearing sounds laid over the music loop.
 *
 * @type {Step[]}
 */
const OVER_MUSIC = [
  [1.3, "hat-on"],
  [2.9, "glasses-on"],
  [4.5, "neck-on"],
  [6.0, "cling"],
  [6.5, "cling", 2],
  [8.0, "seat-on"],
  [9.4, "face-on"],
  [10.4, "hat-off"],
];

const SHEET = {
  columns: 5,
  cellWidth: 300,
  cellHeight: 104,
  waveTop: 26,
  waveHeight: 62,
  gutter: 20,
  margin: 30,
  heading: 34,
  top: 84,
  ground: "#0e1a2b",
  panel: "#13233a",
  rule: "#2a3f5c",
  text: "#e4eef8",
  muted: "#9fb4c9",
  wave: "#7cc7f2",
};

/**
 * Transforms a signal to its spectrum in place, by a radix-2 fast Fourier
 * transform.
 *
 * @param {Float64Array} real A power of two long.
 * @param {Float64Array} imaginary
 * @returns {void}
 */
function transform(real, imaginary) {
  const size = real.length;
  for (let i = 1, j = 0; i < size; i++) {
    let bit = size >> 1;
    for (; j & bit; bit >>= 1) {
      j ^= bit;
    }
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
      [imaginary[i], imaginary[j]] = [imaginary[j], imaginary[i]];
    }
  }
  for (let span = 2; span <= size; span *= 2) {
    const half = span / 2;
    const stepReal = Math.cos((-2 * Math.PI) / span);
    const stepImaginary = Math.sin((-2 * Math.PI) / span);
    for (let start = 0; start < size; start += span) {
      let turnReal = 1;
      let turnImaginary = 0;
      for (let low = start; low < start + half; low++) {
        const high = low + half;
        const partReal =
          real[high] * turnReal - imaginary[high] * turnImaginary;
        const partImaginary =
          real[high] * turnImaginary + imaginary[high] * turnReal;
        real[high] = real[low] - partReal;
        imaginary[high] = imaginary[low] - partImaginary;
        real[low] += partReal;
        imaginary[low] += partImaginary;
        const nextReal = turnReal * stepReal - turnImaginary * stepImaginary;
        turnImaginary = turnReal * stepImaginary + turnImaginary * stepReal;
        turnReal = nextReal;
      }
    }
  }
}

/**
 * Returns the gain of the A-weighting curve, which follows how well the ear
 * hears each frequency.
 *
 * @param {number} hz
 * @returns {number}
 */
function aWeight(hz) {
  const square = hz * hz;
  const mids = Math.sqrt((square + 107.7 ** 2) * (square + 737.9 ** 2));
  const ends = (square + 20.6 ** 2) * (square + 12194 ** 2);
  return (1.2589 * 12194 ** 2 * square * square) / (ends * mids);
}

/**
 * Measures a sound's loudest moment from its spectrum: the A-weighted energy
 * of its loudest 200 ms, in dB.
 *
 * @param {Float64Array} real The spectrum, which is overwritten.
 * @param {Float64Array} imaginary
 * @param {number} length The sound's length in samples.
 * @param {number} rate
 * @returns {number}
 */
function loudestMoment(real, imaginary, length, rate) {
  const size = real.length;
  for (let bin = 0; bin < size; bin++) {
    const weight = aWeight((Math.min(bin, size - bin) * rate) / size);
    real[bin] *= weight;
    imaginary[bin] *= -weight;
  }
  transform(real, imaginary);
  const span = Math.round(LOUD_SECONDS * rate);
  let energy = 0;
  let most = 0;
  for (let i = 0; i < length; i++) {
    energy += (real[i] / size) ** 2;
    energy -= i >= span ? (real[i - span] / size) ** 2 : 0;
    most = Math.max(most, energy);
  }
  return 10 * Math.log10(most / span);
}

/**
 * Measures a buffer's loudness and where its energy lies.
 *
 * @param {Float32Array} buffer
 * @param {number} rate
 * @returns {Measure}
 */
function measure(buffer, rate) {
  const size = 2 ** Math.ceil(Math.log2(buffer.length));
  const real = new Float64Array(size);
  const imaginary = new Float64Array(size);
  real.set(buffer);
  transform(real, imaginary);
  let total = 0;
  let weighted = 0;
  let mid = 0;
  let high = 0;
  let top = 0;
  for (let bin = 1; bin < size / 2; bin++) {
    const hz = (bin * rate) / size;
    const power = real[bin] ** 2 + imaginary[bin] ** 2;
    total += power;
    weighted += power * hz;
    mid += hz >= 250 && hz <= 900 ? power : 0;
    high += hz > 6000 ? power : 0;
    top += hz > 5000 ? power : 0;
  }
  return {
    ms: (1000 * buffer.length) / rate,
    peakDb: decibels(peak(buffer)),
    rmsDb: decibels(rms(buffer)),
    centroid: weighted / total,
    mid: mid / total,
    high: high / total,
    top: top / total,
    loudDb: loudestMoment(real, imaginary, buffer.length, rate),
  };
}

/**
 * Formats a share as a percentage with one decimal.
 *
 * @param {number} share
 * @returns {string}
 */
function percent(share) {
  return `${(100 * share).toFixed(1)}%`;
}

/**
 * Returns the RMS range a sound is held to, in dBFS.
 *
 * @param {string} name
 * @returns {number[]} The quietest and the loudest.
 */
function rmsRange(name) {
  if (FAINT.includes(name)) {
    return FAINT_RMS;
  }
  if (name.startsWith(ANSWER_PREFIX)) {
    return ANSWER_RMS;
  }
  return CELEBRATIONS.includes(name) ? CELEBRATION_RMS : COMMON_RMS;
}

/**
 * Lists the targets a sound misses, in plain words.
 *
 * @param {string} name
 * @param {Float32Array} buffer
 * @param {Measure} measured
 * @returns {string[]}
 */
function misses(name, buffer, measured) {
  const found = [];
  const [shortest, longest, tonal] = TARGETS[name];
  const [quietest, loudest] = rmsRange(name);
  const rmsDb = measured.rmsDb.toFixed(1);
  if (!buffer.every(Number.isFinite)) {
    found.push("holds a sample that is not a number");
  }
  if (buffer[0] !== 0 || buffer[buffer.length - 1] !== 0) {
    found.push("does not start and end at zero");
  }
  if (measured.peakDb > PEAK_LIMIT_DB) {
    found.push(`peaks at ${measured.peakDb.toFixed(1)} dBFS`);
  }
  if (measured.ms < shortest - 0.5 || measured.ms > longest + 0.5) {
    found.push(
      `runs ${measured.ms.toFixed(0)} ms, not ${shortest} to ${longest}`,
    );
  }
  if (measured.rmsDb < quietest || measured.rmsDb > loudest) {
    found.push(`has an RMS of ${rmsDb} dBFS, not ${quietest} to ${loudest}`);
  }
  if (tonal && measured.mid < MID_FLOOR) {
    found.push(`has ${percent(measured.mid)} of its energy from 250 to 900 Hz`);
  }
  if (measured.high > HIGH_CEILING) {
    found.push(`has ${percent(measured.high)} of its energy above 6 kHz`);
  }
  return found;
}

/**
 * Packs a buffer as a 16-bit mono WAV file.
 *
 * @param {Float32Array} buffer
 * @param {number} rate
 * @returns {Buffer}
 */
function wavFile(buffer, rate) {
  const file = Buffer.alloc(44 + 2 * buffer.length);
  file.write("RIFF", 0, "latin1");
  file.writeUInt32LE(36 + 2 * buffer.length, 4);
  file.write("WAVEfmt ", 8, "latin1");
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(rate, 24);
  file.writeUInt32LE(2 * rate, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36, "latin1");
  file.writeUInt32LE(2 * buffer.length, 40);
  for (let i = 0; i < buffer.length; i++) {
    const sample = Math.max(-1, Math.min(1, buffer[i]));
    file.writeInt16LE(Math.round(32767 * sample), 44 + 2 * i);
  }
  return file;
}

/**
 * Writes a buffer as a WAV file under `out/` and encodes that as mono AAC in
 * an `.m4a` file, the same bytes on every run.
 *
 * @param {Float32Array} buffer
 * @param {string} path The `.m4a` file's path, relative to this folder.
 * @param {number} rate
 * @returns {Promise<void>}
 */
async function writeM4a(buffer, path, rate) {
  const wav = `${HERE}out/${path.replace("/", "-").replace(".m4a", ".wav")}`;
  await writeFile(wav, wavFile(buffer, rate));
  const quiet = ["-hide_banner", "-loglevel", "error", "-y"];
  const exact = ["-map_metadata", "-1", "-fflags", "+bitexact"];
  const aac = [
    "-flags:a",
    "+bitexact",
    "-c:a",
    "aac",
    "-b:a",
    "96k",
    "-ac",
    "1",
  ];
  const output = ["-movflags", "+faststart", HERE + path];
  await run("ffmpeg", [...quiet, "-i", wav, ...exact, ...aac, ...output]);
}

/**
 * Decodes an `.m4a` file back to samples with ffmpeg.
 *
 * @param {string} path Relative to this folder.
 * @param {number} rate
 * @returns {Promise<Float32Array>}
 */
async function decodeM4a(path, rate) {
  const quiet = ["-hide_banner", "-loglevel", "error"];
  const raw = ["-f", "f32le", "-ac", "1", "-ar", String(rate), "pipe:1"];
  const { stdout } = await run(
    "ffmpeg",
    [...quiet, "-i", HERE + path, ...raw],
    {
      encoding: "buffer",
      maxBuffer: 2 ** 28,
    },
  );
  const bytes = stdout.buffer.slice(
    stdout.byteOffset,
    stdout.byteOffset + stdout.length,
  );
  return new Float32Array(bytes);
}

/**
 * Lays every sound end to end with a gap of silence before each and after
 * the last, each starting on a whole millisecond.
 *
 * @param {Map<string, Float32Array>} sounds
 * @param {number} rate
 * @returns {{ buffer: Float32Array, starts: Map<string, number> }} The
 *   sprite, and each sound's start in seconds.
 */
function buildSprite(sounds, rate) {
  const starts = new Map();
  let cursor = GAP;
  for (const [name, buffer] of sounds) {
    starts.set(name, cursor);
    cursor = Math.round(1000 * (cursor + buffer.length / rate + GAP)) / 1000;
  }
  const sprite = silence(cursor, rate);
  for (const [name, buffer] of sounds) {
    mixInto(sprite, buffer, starts.get(name), 1, rate);
  }
  return { buffer: sprite, starts };
}

/**
 * Finds how far a decoded sprite's copy of a sound sits from where the
 * sprite's map says it starts.
 *
 * @param {Float32Array} decoded
 * @param {Float32Array} sound
 * @param {number} start The sound's first sample by the map.
 * @returns {number} The offset in samples, of at most 128 either way, at
 *   which the two match best.
 */
function drift(decoded, sound, start) {
  let best = 0;
  let bestMatch = -Infinity;
  for (let lag = -128; lag <= 128; lag++) {
    let match = 0;
    for (let i = 0; i < sound.length; i += 2) {
      match += sound[i] * (decoded[start + lag + i] ?? 0);
    }
    if (match > bestMatch) {
      bestMatch = match;
      best = lag;
    }
  }
  return best;
}

/**
 * Mixes a reel: sounds at their moments, with half a second of quiet after
 * the last.
 *
 * @param {Step[]} steps
 * @param {Map<string, Float32Array>} sounds
 * @param {number} rate
 * @returns {Float32Array}
 */
function buildReel(steps, sounds, rate) {
  const placed = [];
  let end = 0;
  for (const [at, name, semitones = 0] of steps) {
    const buffer = repitch(sounds.get(name), 2 ** (semitones / 12));
    placed.push({ at, buffer });
    end = Math.max(end, at + buffer.length / rate);
  }
  const reel = silence(end + 0.5, rate);
  for (const { at, buffer } of placed) {
    mixInto(reel, buffer, at, 1, rate);
  }
  return softLimit(reel, amplitude(-1), 0.7);
}

/**
 * Draws one sound's cell of the sheet: its name, its length and loudness,
 * and its waveform.
 *
 * @param {string} name
 * @param {Float32Array} buffer
 * @param {Measure} measured
 * @param {number} x
 * @param {number} y
 * @returns {string} SVG markup.
 */
function sheetCell(name, buffer, measured, x, y) {
  const width = SHEET.cellWidth - SHEET.gutter;
  const top = y + SHEET.waveTop;
  const middle = top + SHEET.waveHeight / 2;
  const scale = SHEET.waveHeight / 2 / amplitude(PEAK_LIMIT_DB);
  const upper = [];
  const lower = [];
  for (let column = 0; column < width; column++) {
    const from = Math.floor((column * buffer.length) / width);
    const to = Math.floor(((column + 1) * buffer.length) / width);
    let highest = 0;
    let lowest = 0;
    for (let i = from; i < Math.max(from + 1, to); i++) {
      highest = Math.max(highest, buffer[i]);
      lowest = Math.min(lowest, buffer[i]);
    }
    upper.push(`${x + column},${(middle - highest * scale - 0.5).toFixed(1)}`);
    lower.push(`${x + column},${(middle - lowest * scale + 0.5).toFixed(1)}`);
  }
  const outline = [...upper, ...lower.reverse()].join(" ");
  const note = `${measured.ms.toFixed(0)} ms · ${measured.rmsDb.toFixed(1)} dBFS`;
  return [
    `<text x="${x}" y="${y + 14}" class="name">${name}</text>`,
    `<text x="${x + width}" y="${y + 14}" class="note" text-anchor="end">${note}</text>`,
    `<rect x="${x}" y="${top}" width="${width}" height="${SHEET.waveHeight}" rx="4" fill="${SHEET.panel}"/>`,
    `<line x1="${x}" x2="${x + width}" y1="${middle}" y2="${middle}" stroke="${SHEET.rule}"/>`,
    `<polygon points="${outline}" fill="${SHEET.wave}"/>`,
  ].join("");
}

/**
 * Draws the sheet: every sound's waveform under its group's title, each over
 * its own length and all on one loudness scale.
 *
 * @param {Map<string, Float32Array>} sounds
 * @param {Map<string, Measure>} measures
 * @returns {string} An SVG document.
 */
function sheetSvg(sounds, measures) {
  const width =
    2 * SHEET.margin + SHEET.columns * SHEET.cellWidth - SHEET.gutter;
  const names = [...sounds.keys()];
  const parts = [];
  let y = SHEET.top;
  let next = 0;
  for (const [title, count] of GROUPS) {
    parts.push(
      `<text x="${SHEET.margin}" y="${y + 16}" class="group">${title}</text>`,
    );
    y += SHEET.heading;
    for (let i = 0; i < count; i++, next++) {
      const name = names[next];
      const x = SHEET.margin + (i % SHEET.columns) * SHEET.cellWidth;
      const row = y + Math.floor(i / SHEET.columns) * SHEET.cellHeight;
      parts.push(sheetCell(name, sounds.get(name), measures.get(name), x, row));
    }
    y += Math.ceil(count / SHEET.columns) * SHEET.cellHeight + 8;
  }
  const height = y + SHEET.margin - 16;
  const style = [
    `text { font-family: "Inter", sans-serif; fill: ${SHEET.text}; }`,
    ".title { font-size: 26px; font-weight: 700; }",
    `.lead { font-size: 14px; fill: ${SHEET.muted}; }`,
    ".group { font-size: 16px; font-weight: 700; }",
    ".name { font-size: 14px; font-weight: 600; }",
    `.note { font-size: 12px; fill: ${SHEET.muted}; }`,
  ].join(" ");
  const lead =
    "Each waveform runs over its own length. All share one loudness scale: " +
    `a full box is the peak limit of ${PEAK_LIMIT_DB} dBFS. ` +
    "Beside each name are its length and its RMS in dBFS.";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<style>${style}</style>`,
    `<rect width="${width}" height="${height}" fill="${SHEET.ground}"/>`,
    `<text x="${SHEET.margin}" y="44" class="title">Liana's House of Loom: ${names.length} sounds</text>`,
    `<text x="${SHEET.margin}" y="68" class="lead">${lead}</text>`,
    ...parts,
    "</svg>",
  ].join("\n");
}

/**
 * Formats one row of a Markdown table, the first cell to the left and the
 * rest to the right.
 *
 * @param {string[]} cells
 * @param {number[]} widths
 * @returns {string}
 */
function tableRow(cells, widths) {
  const padded = [];
  for (let column = 0; column < cells.length; column++) {
    const cell = cells[column];
    const width = widths[column];
    padded.push(column === 0 ? cell.padEnd(width) : cell.padStart(width));
  }
  return `| ${padded.join(" | ")} |`;
}

/**
 * Formats a Markdown table the way Prettier does, so that the file passes
 * its check as written.
 *
 * @param {string[]} head
 * @param {string[][]} rows
 * @returns {string}
 */
function markdownTable(head, rows) {
  const widths = [];
  const rule = [];
  for (let column = 0; column < head.length; column++) {
    let width = Math.max(3, head[column].length);
    for (const row of rows) {
      width = Math.max(width, row[column].length);
    }
    widths.push(width);
    rule.push(column === 0 ? "-".repeat(width) : `${"-".repeat(width - 1)}:`);
  }
  const lines = [tableRow(head, widths), tableRow(rule, widths)];
  for (const row of rows) {
    lines.push(tableRow(row, widths));
  }
  return lines.join("\n");
}

/**
 * Writes the measures as Markdown: a row a sound, then what stands out, what
 * misses a target, and what the targets are.
 *
 * @param {Map<string, Measure>} measures
 * @param {Map<string, string[]>} missed
 * @param {string[]} notes Further paragraphs.
 * @returns {string}
 */
function measuresMarkdown(measures, missed, notes) {
  const rows = [];
  const failing = [];
  let longest = SOUND_NAMES[0];
  let shortest = SOUND_NAMES[0];
  let loudest = SOUND_NAMES[0];
  let quietest = SOUND_NAMES[0];
  for (const [name, measured] of measures) {
    rows.push([
      name,
      measured.ms.toFixed(0),
      measured.peakDb.toFixed(1),
      measured.rmsDb.toFixed(1),
      measured.centroid.toFixed(0),
      percent(measured.mid),
      percent(measured.high),
    ]);
    longest = measured.ms > measures.get(longest).ms ? name : longest;
    shortest = measured.ms < measures.get(shortest).ms ? name : shortest;
    loudest = measured.rmsDb > measures.get(loudest).rmsDb ? name : loudest;
    quietest = measured.rmsDb < measures.get(quietest).rmsDb ? name : quietest;
    if (missed.get(name).length > 0) {
      failing.push(`\`${name}\` ${missed.get(name).join(" and ")}`);
    }
  }
  const head = ["Sound", "Length (ms)", "Peak (dBFS)", "RMS (dBFS)"];
  head.push("Centroid (Hz)", "250 to 900 Hz", "Above 6 kHz");
  const summary = [
    `The longest sound is \`${longest}\` at ${measures.get(longest).ms.toFixed(0)} ms`,
    `and the shortest is \`${shortest}\` at ${measures.get(shortest).ms.toFixed(0)} ms.`,
    `The loudest is \`${loudest}\` at ${measures.get(loudest).rmsDb.toFixed(1)} dBFS RMS`,
    `and the quietest is \`${quietest}\` at ${measures.get(quietest).rmsDb.toFixed(1)} dBFS RMS.`,
    failing.length === 0
      ? "Every sound meets its targets."
      : `${failing.length} of ${measures.size} sounds miss a target: ${failing.join("; ")}.`,
  ];
  const targets = [
    "The targets are a length within the range the design gives,",
    "a first and a last sample at zero,",
    `a peak no higher than ${PEAK_LIMIT_DB} dBFS,`,
    `an RMS of ${COMMON_RMS.join(" to ")} dBFS`,
    `(${CELEBRATION_RMS.join(" to ")} for the celebrations \`${CELEBRATIONS.join("`, `")}\`,`,
    `${ANSWER_RMS.join(" to ")} for the answers,`,
    `and under ${FAINT_RMS[1]} for \`${FAINT.join("`, `")}\`),`,
    `at least ${100 * MID_FLOOR}% of the energy from 250 to 900 Hz for a sound that carries a note,`,
    `and under ${100 * HIGH_CEILING}% above 6 kHz for every sound.`,
    "A thing taken off must also be shorter than the same thing put on,",
    `and an answer must be no louder than \`${ANSWER_CEILING}\`.`,
    "The RMS is taken over a sound's whole length, and the centroid is the mean frequency of its power spectrum.",
  ];
  return [
    "# Sound measures",
    "`make-sounds.mjs` writes this file on every run, so a change made here by hand is lost.",
    markdownTable(head, rows),
    summary.join(" "),
    targets.join(" "),
    ...notes,
  ]
    .join("\n\n")
    .concat("\n");
}

/**
 * Renders everything and prints a short summary.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const started = performance.now();
  const stale = ["out", "reels", "sprite.m4a", "sprite.json", "measures.md"];
  for (const output of [...stale, "sheet.webp", "music-loop.m4a"]) {
    await rm(HERE + output, { recursive: true, force: true });
  }
  await mkdir(`${HERE}out`);
  await mkdir(`${HERE}reels`);

  const sounds = new Map();
  const measures = new Map();
  const missed = new Map();
  for (const name of SOUND_NAMES) {
    const buffer = render(name, RATE);
    sounds.set(name, buffer);
    measures.set(name, measure(buffer, RATE));
    missed.set(name, misses(name, buffer, measures.get(name)));
  }
  for (const [on, off] of PAIRS) {
    if (measures.get(off).ms >= measures.get(on).ms) {
      missed.get(off).push(`is no shorter than \`${on}\``);
    }
  }
  const ceiling = measures.get(ANSWER_CEILING).loudDb;
  let softestAnswer = Infinity;
  let loudestAnswer = -Infinity;
  for (const name of SOUND_NAMES) {
    if (!name.startsWith(ANSWER_PREFIX)) {
      continue;
    }
    const { loudDb } = measures.get(name);
    softestAnswer = Math.min(softestAnswer, loudDb);
    loudestAnswer = Math.max(loudestAnswer, loudDb);
    if (loudDb > ceiling) {
      missed.get(name).push(`is louder than \`${ANSWER_CEILING}\``);
    }
  }

  const sprite = buildSprite(sounds, RATE);
  const loop = renderLoop(RATE);
  const loopMeasure = measure(loop, RATE);
  const underSounds = gain(resize(loop, MUSIC_REEL_SECONDS, RATE), MUSIC_GAIN);
  mixInto(underSounds, buildReel(OVER_MUSIC, sounds, RATE), 0, 1, RATE);
  const musicReel = fade(underSounds, 0, 1, RATE);
  const writes = [
    writeM4a(sprite.buffer, "sprite.m4a", RATE),
    writeM4a(loop, "music-loop.m4a", RATE),
    writeM4a(musicReel, "reels/music-with-sounds.m4a", RATE),
  ];
  const reelSeconds = [MUSIC_REEL_SECONDS];
  for (const [name, steps] of Object.entries(REELS)) {
    const reel = buildReel(steps, sounds, RATE);
    reelSeconds.push(reel.length / RATE);
    writes.push(writeM4a(reel, `reels/${name}.m4a`, RATE));
  }
  for (const [name, buffer] of sounds) {
    writes.push(writeFile(`${HERE}out/${name}.wav`, wavFile(buffer, RATE)));
  }
  await Promise.all(writes);

  const map = { rate: RATE, sounds: {} };
  for (const [name, buffer] of sounds) {
    map.sounds[name] = {
      start: Number(sprite.starts.get(name).toFixed(3)),
      length: Number((buffer.length / RATE).toFixed(3)),
    };
  }
  await writeFile(`${HERE}sprite.json`, `${JSON.stringify(map, null, 2)}\n`);

  const decoded = await decodeM4a("sprite.m4a", RATE);
  const extra = decoded.length - sprite.buffer.length;
  let worstDrift = 0;
  for (const [name, buffer] of sounds) {
    const start = Math.round(map.sounds[name].start * RATE);
    worstDrift = Math.max(worstDrift, Math.abs(drift(decoded, buffer, start)));
  }
  const spriteSeconds = (sprite.buffer.length / RATE).toFixed(3);
  const decodedSeconds = (decoded.length / RATE).toFixed(3);
  const driftMs = ((1000 * worstDrift) / RATE).toFixed(1);
  const spriteHolds = extra >= 0 && extra < AAC_FRAME && worstDrift <= 1;
  if (!spriteHolds) {
    process.exitCode = 1;
  }

  const loopSeconds = (loopMeasure.ms / 1000).toFixed(3);
  const notes = [
    [
      "How loud a sound is heard is judged by the A-weighted energy of its loudest 200 ms.",
      `By that, \`${ANSWER_CEILING}\` is at ${ceiling.toFixed(1)} dB`,
      `and the answers run from ${softestAnswer.toFixed(1)} to ${loudestAnswer.toFixed(1)} dB.`,
    ].join(" "),
    [
      `The sprite is ${spriteSeconds} s long.`,
      `Decoded back from \`sprite.m4a\` it is ${decodedSeconds} s, which is the sprite padded to a whole AAC frame,`,
      `and every sound sits within ${driftMs} ms of its start in \`sprite.json\`.`,
    ].join(" "),
    [
      `The draft music loop is ${loopSeconds} s long, peaks at ${loopMeasure.peakDb.toFixed(1)} dBFS`,
      `and has an RMS of ${loopMeasure.rmsDb.toFixed(1)} dBFS and a centroid of ${loopMeasure.centroid.toFixed(0)} Hz.`,
      `It holds ${(100 * loopMeasure.top).toFixed(3)}% of its energy above 5 kHz.`,
    ].join(" "),
  ];
  await writeFile(
    `${HERE}measures.md`,
    measuresMarkdown(measures, missed, notes),
  );
  await sharp(Buffer.from(sheetSvg(sounds, measures)))
    .webp({ quality: 86 })
    .toFile(`${HERE}sheet.webp`);

  const failing = [];
  for (const [name, found] of missed) {
    if (found.length > 0) {
      failing.push(`${name} ${found.join(" and ")}`);
    }
  }
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  const shortestReel = Math.min(...reelSeconds).toFixed(1);
  const longestReel = Math.max(...reelSeconds).toFixed(1);
  console.log(
    [
      `Rendered ${sounds.size} sounds at ${RATE} Hz in ${seconds} s.`,
      `Sprite: ${spriteSeconds} s, decoded ${decodedSeconds} s, offsets within ${driftMs} ms: ${spriteHolds ? "holds" : "DOES NOT HOLD"}.`,
      `Reels: ${reelSeconds.length}, from ${shortestReel} to ${longestReel} s. Music loop: ${loopSeconds} s.`,
      failing.length === 0
        ? "Every sound meets its targets."
        : `Missing a target: ${failing.join("; ")}.`,
    ].join("\n"),
  );
}

await main();
