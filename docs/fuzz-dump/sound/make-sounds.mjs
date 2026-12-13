/**
 * Renders every sound in `sounds.mjs`, checks each against the limits for
 * a phone speaker and a soft game, and writes the sprite and its map, a
 * table of measures, a sheet of pictures and four reels into this folder.
 * Run it with `node make-sounds.mjs`; when a sound breaks a limit it says
 * which and exits non-zero, before writing anything.
 */

import { spawnSync } from "node:child_process";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sharp, tidy } from "../tidy.mjs";
import { LADDER, SOUNDS } from "./sounds.mjs";
import { RATE, limit, mix, resample, toDb } from "./synth.mjs";

/** @import { Layer } from "./synth.mjs" */

/**
 * @typedef {object} Measure what one sound measures, before encoding
 * @property {string} name
 * @property {Float32Array} x the samples
 * @property {number} length in milliseconds
 * @property {number} peak in dBFS
 * @property {number} rms in dBFS
 * @property {number} peakAt the time of the peak, in milliseconds
 * @property {number} centroid the energy-weighted mean frequency, in hertz
 * @property {number} high the share of energy above 6 kHz
 * @property {number} low the share of energy below 200 Hz
 */

/**
 * @typedef {object} Cue one sound placed on a reel's timeline
 * @property {string} sound
 * @property {number} at in seconds
 * @property {number} [rate] the playback rate
 * @property {number} [gain]
 */

const HERE = fileURLToPath(new URL(".", import.meta.url));

const NAMES = [
  "move",
  "step",
  "turn",
  "squeeze",
  "refuse",
  "drop",
  "land",
  "pocket",
  "row-1",
  "row-2",
  "row-3",
  "row-4",
  "crackle",
  "hop",
  "chain",
  "level",
  "arrive",
  "static-full",
  "shake",
  "tumble",
  "worry",
  "relief",
  "over",
  "best",
  "start",
  "pause",
  "resume",
  "count",
  "button",
];

/** @type {Record<string, [number, number]>} */
const LOUDNESS = {
  move: [-24, -14],
  step: [-24, -14],
  count: [-24, -14],
  button: [-24, -14],
  turn: [-18, -9],
  squeeze: [-18, -9],
  refuse: [-18, -9],
  land: [-18, -9],
  pocket: [-18, -9],
  hop: [-18, -9],
  tumble: [-18, -9],
  pause: [-18, -9],
  resume: [-18, -9],
};
const LOUD = /** @type {[number, number]} */ ([-12, -3]);
const HEAVY = ["drop", "shake", "worry"];
const GAP = 0.1;

/**
 * Transforms arrays of real and imaginary parts in place with a radix-2
 * FFT.
 *
 * @param {Float64Array} re
 * @param {Float64Array} im
 * @returns {void}
 */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) {
      j ^= bit;
    }
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const angle = (-2 * Math.PI) / size;
    for (let k = 0; k < half; k++) {
      const wr = Math.cos(angle * k);
      const wi = Math.sin(angle * k);
      for (let start = 0; start < n; start += size) {
        const a = start + k;
        const b = a + half;
        const tr = re[b] * wr - im[b] * wi;
        const ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
}

/**
 * Returns the power in each frequency bin of a stretch of samples, zero
 * padded to a power of two.
 *
 * @param {Float32Array | Float64Array} x
 * @param {number} size a power of two at least as long as `x`
 * @returns {Float64Array} `size / 2 + 1` bins, `RATE / size` hertz apart
 */
function power(x, size) {
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  re.set(x.subarray(0, size));
  fft(re, im);
  const out = new Float64Array(size / 2 + 1);
  for (let k = 0; k < out.length; k++) {
    out[k] = re[k] * re[k] + im[k] * im[k];
  }
  return out;
}

/**
 * Returns what a sound measures: its length, levels, the time of its peak
 * and how its energy spreads across frequencies.
 *
 * @param {string} name
 * @param {Float32Array} x
 * @returns {Measure}
 */
function measure(name, x) {
  let top = 0;
  let topAt = 0;
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    if (a > top) {
      top = a;
      topAt = i;
    }
    sum += x[i] * x[i];
  }
  let size = 8192;
  while (size < x.length) {
    size *= 2;
  }
  const bins = power(x, size);
  let total = 0;
  let low = 0;
  let high = 0;
  let weighted = 0;
  for (let k = 0; k < bins.length; k++) {
    const hz = (k * RATE) / size;
    total += bins[k];
    weighted += hz * bins[k];
    if (hz < 200) {
      low += bins[k];
    } else if (hz > 6000) {
      high += bins[k];
    }
  }
  return {
    name,
    x,
    length: (x.length / RATE) * 1000,
    peak: toDb(top),
    rms: toDb(Math.sqrt(sum / x.length)),
    peakAt: (topAt / RATE) * 1000,
    centroid: weighted / total,
    high: high / total,
    low: low / total,
  };
}

/**
 * Returns every way a sound breaks the limits, as sentences.
 *
 * @param {Measure} m
 * @param {Float32Array} again a second render, which must be identical
 * @returns {string[]}
 */
function breaches(m, again) {
  const out = [];
  const { name, x } = m;
  if (!x.every(Number.isFinite)) {
    out.push(`${name} has samples that are not finite numbers.`);
  }
  if (again.length !== x.length || again.some((v, i) => v !== x[i])) {
    out.push(`${name} renders differently each time.`);
  }
  if (x[0] !== 0 || x[x.length - 1] !== 0) {
    out.push(`${name} does not start and end at exactly 0.`);
  }
  if (m.peakAt < 2) {
    out.push(`${name} peaks at ${m.peakAt.toFixed(2)} ms, under 2 ms.`);
  }
  if (m.high >= 0.02) {
    out.push(
      `${name} has ${percent(m.high)} of its energy above 6 kHz (limit 2%).`,
    );
  }
  const lowLimit = HEAVY.includes(name) ? 0.3 : 0.15;
  if (m.low >= lowLimit) {
    out.push(
      `${name} has ${percent(m.low)} of its energy below 200 Hz (limit ${percent(lowLimit)}).`,
    );
  }
  const [floor, ceiling] = LOUDNESS[name] ?? LOUD;
  const peak = Math.round(m.peak * 100) / 100;
  if (peak < floor || peak > ceiling || peak > -3) {
    out.push(
      `${name} peaks at ${m.peak.toFixed(2)} dBFS, outside ${floor} to ${ceiling} dBFS.`,
    );
  }
  return out;
}

/**
 * Returns every way the exports of `sounds.mjs` differ from the brief.
 *
 * @returns {string[]}
 */
function shapeBreaches() {
  const out = [];
  const keys = Object.keys(SOUNDS);
  const missing = NAMES.filter((name) => !keys.includes(name));
  const extra = keys.filter((name) => !NAMES.includes(name));
  if (missing.length > 0) {
    out.push(`SOUNDS lacks ${missing.join(", ")}.`);
  }
  if (extra.length > 0) {
    out.push(`SOUNDS has sounds the brief does not name: ${extra.join(", ")}.`);
  }
  const steps = [0, 2, 4, 7, 9, 12, 14, 16];
  if (
    LADDER.length !== 8 ||
    LADDER.some((rate, i) => Math.abs(rate - 2 ** (steps[i] / 12)) > 1e-9)
  ) {
    out.push("LADDER is not C major pentatonic from the root, 8 steps.");
  }
  for (const name of keys) {
    if (
      typeof SOUNDS[name].when !== "string" ||
      !SOUNDS[name].when.endsWith(".")
    ) {
      out.push(`${name} needs a "when" sentence.`);
    }
  }
  return out;
}

/**
 * Returns a share as a percentage with two decimals.
 *
 * @param {number} share
 * @returns {string}
 */
function percent(share) {
  return `${(share * 100).toFixed(2)}%`;
}

/**
 * Encodes mono samples at `RATE` to an AAC file at about 96 kb/s, the
 * same bytes for the same samples.
 *
 * @param {Float32Array} x
 * @param {string} path
 * @returns {void}
 */
function encode(x, path) {
  const result = spawnSync(
    "ffmpeg",
    [
      ["-hide_banner", "-loglevel", "error", "-y"],
      ["-f", "f32le", "-ar", String(RATE), "-ac", "1", "-i", "pipe:0"],
      ["-c:a", "aac", "-b:a", "96k", "-map_metadata", "-1"],
      ["-fflags", "+bitexact", "-flags:a", "+bitexact"],
      ["-movflags", "+faststart", path],
    ].flat(),
    { input: new Uint8Array(x.buffer, x.byteOffset, x.byteLength) },
  );
  if (result.status !== 0) {
    throw new Error(`ffmpeg could not write ${path}: ${result.stderr}`);
  }
}

/**
 * Returns every sound end to end in name order, with silence before,
 * between and after them, and where each one starts.
 *
 * @param {Measure[]} measures in name order
 * @returns {{ audio: Float32Array, map: Record<string, { start: number, length: number }> }}
 */
function sprite(measures) {
  /** @type {Record<string, { start: number, length: number }>} */
  const map = {};
  /** @type {Layer[]} */
  const layers = [];
  let cursor = Math.round(GAP * RATE);
  for (const { name, x } of measures) {
    layers.push({ signal: x, at: cursor / RATE });
    map[name] = {
      start: Math.round((cursor / RATE) * 1e4) / 1e4,
      length: Math.round((x.length / RATE) * 1e4) / 1e4,
    };
    cursor += x.length + Math.round(GAP * RATE);
  }
  return { audio: mix(layers, cursor / RATE), map };
}

/**
 * Returns the Markdown of the table of measures.
 *
 * @param {Measure[]} measures
 * @returns {string}
 */
function table(measures) {
  const rows = measures.map(
    (m) =>
      `| ${m.name} | ${Math.round(m.length)} | ${m.peak.toFixed(1)} | ${m.rms.toFixed(1)} | ${m.peakAt.toFixed(1)} | ${Math.round(m.centroid)} | ${percent(m.high)} | ${percent(m.low)} |`,
  );
  return [
    "# Sound measures",
    "",
    "Written by `node make-sounds.mjs` from the samples `sounds.mjs` makes, before AAC encoding. The frequency figures come from one FFT of the whole sound; the centroid is weighted by energy.",
    "",
    "Limits: under 2% of the energy above 6 kHz; under 15% below 200 Hz (30% for drop, shake and worry); the peak no sooner than 2 ms in; peaks from -24 to -14 dBFS for move, step, count and button, -18 to -9 for turn, squeeze, refuse, land, pocket, hop, tumble, pause and resume, and -12 to -3 for the rest.",
    "",
    "| Sound | Length (ms) | Peak (dBFS) | RMS (dBFS) | Peak at (ms) | Centroid (Hz) | Above 6 kHz | Below 200 Hz |",
    "| --- | --: | --: | --: | --: | --: | --: | --: |",
    ...rows,
    "",
  ].join("\n");
}

const SHEET = {
  width: 1232,
  margin: 24,
  gutter: 16,
  columns: 3,
  head: 96,
  card: { width: 384, height: 152, title: 26, wave: 58, strip: 48 },
  bands: 48,
  lowHz: 80,
  highHz: 10000,
  floorDb: -72,
};

/** Blue sequential ramp, from the surface for silence to deep for loud. */
const RAMP = ["#ffffff", "#cce3fd", "#84b9f3", "#338ced", "#1b64be", "#0e3d7e"];

/**
 * Returns the color of a level on the sequential ramp, as RGB.
 *
 * @param {number} u 0 for the floor, 1 for the loudest
 * @returns {[number, number, number]}
 */
function shade(u) {
  const pos = Math.min(1, Math.max(0, u)) * (RAMP.length - 1);
  const k = Math.min(RAMP.length - 2, Math.floor(pos));
  const f = pos - k;
  const a = RAMP[k];
  const b = RAMP[k + 1];
  /** @type {[number, number, number]} */
  const rgb = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const from = parseInt(a.slice(1 + 2 * c, 3 + 2 * c), 16);
    const to = parseInt(b.slice(1 + 2 * c, 3 + 2 * c), 16);
    rgb[c] = Math.round(from + (to - from) * f);
  }
  return rgb;
}

/**
 * Returns the band, counted from the bottom, a frequency falls in on the
 * strip's log scale.
 *
 * @param {number} hz
 * @returns {number}
 */
function bandOf(hz) {
  const { bands, lowHz, highHz } = SHEET;
  return (bands * Math.log(hz / lowHz)) / Math.log(highHz / lowHz);
}

/**
 * Returns a coarse spectrogram of a sound as raw RGB pixels: time across,
 * frequency up on a log scale, darker for louder.
 *
 * @param {Float32Array} x
 * @param {number} width
 * @returns {Buffer}
 */
function spectrogram(x, width) {
  const { bands, lowHz, highHz, floorDb } = SHEET;
  const size = 1024;
  const window = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    window[i] = Math.sin((Math.PI * i) / (size - 1)) ** 2;
  }
  /** @type {Float64Array[]} */
  const columns = [];
  let loudest = 1e-20;
  for (let col = 0; col < width; col++) {
    const center = Math.round(((col + 0.5) / width) * x.length);
    const frame = new Float64Array(size);
    for (let i = 0; i < size; i++) {
      frame[i] = (x[center - size / 2 + i] ?? 0) * window[i];
    }
    const bins = power(frame, size);
    const levels = new Float64Array(bands);
    for (let band = 0; band < bands; band++) {
      const lo = lowHz * (highHz / lowHz) ** (band / bands);
      const hi = lowHz * (highHz / lowHz) ** ((band + 1) / bands);
      const first = Math.floor((lo * size) / RATE);
      const last = Math.max(first, Math.ceil((hi * size) / RATE));
      for (let k = first; k <= last && k < bins.length; k++) {
        levels[band] = Math.max(levels[band], bins[k]);
      }
      loudest = Math.max(loudest, levels[band]);
    }
    columns.push(levels);
  }
  const pixels = Buffer.alloc(width * bands * 3);
  for (let col = 0; col < width; col++) {
    for (let band = 0; band < bands; band++) {
      const db = 10 * Math.log10(columns[col][band] / loudest + 1e-20);
      const [r, g, b] = shade(1 - db / floorDb);
      const offset = ((bands - 1 - band) * width + col) * 3;
      pixels[offset] = r;
      pixels[offset + 1] = g;
      pixels[offset + 2] = b;
    }
  }
  return pixels;
}

/**
 * Returns an SVG path that fills the outline of a waveform, scaled so its
 * peak touches the box.
 *
 * @param {Float32Array} x
 * @param {number} left
 * @param {number} top
 * @param {number} width
 * @param {number} height
 * @returns {string}
 */
function wavePath(x, left, top, width, height) {
  let scale = 0;
  for (const v of x) {
    scale = Math.max(scale, Math.abs(v));
  }
  const mid = top + height / 2;
  const half = height / 2 / (scale || 1);
  const upper = [];
  const lower = [];
  for (let col = 0; col < width; col++) {
    const from = Math.floor((col / width) * x.length);
    const to = Math.max(from + 1, Math.floor(((col + 1) / width) * x.length));
    let hi = 0;
    let lo = 0;
    for (let i = from; i < to; i++) {
      hi = Math.max(hi, x[i]);
      lo = Math.min(lo, x[i]);
    }
    const px = (left + col + 0.5).toFixed(1);
    upper.push(`${px},${(mid - Math.max(hi * half, 0.5)).toFixed(1)}`);
    lower.unshift(`${px},${(mid - Math.min(lo * half, -0.5)).toFixed(1)}`);
  }
  return `M${upper.join("L")}L${lower.join("L")}Z`;
}

/**
 * Returns the SVG of a key to the spectrogram's shades, from the floor to
 * the loudest.
 *
 * @param {number} left
 * @param {number} top
 * @returns {string[]}
 */
function rampKey(left, top) {
  const steps = 24;
  const width = 220;
  const out = [];
  for (let k = 0; k < steps; k++) {
    const [r, g, b] = shade(k / (steps - 1));
    out.push(
      `<rect x="${(left + (k * width) / steps).toFixed(1)}" y="${top}" width="${(width / steps + 0.5).toFixed(1)}" height="12" fill="rgb(${r},${g},${b})"/>`,
    );
  }
  out.push(
    `<rect x="${left}" y="${top}" width="${width}" height="12" fill="none" stroke="#d6d6d6"/>`,
    `<text x="${left}" y="${top + 28}" font-size="12" fill="#666666">${SHEET.floorDb} dB</text>`,
    `<text x="${left + width}" y="${top + 28}" font-size="12" fill="#666666" text-anchor="end">0 dB, the loudest moment</text>`,
  );
  return out;
}

/**
 * Returns text with the characters SVG reserves escaped.
 *
 * @param {string} text
 * @returns {string}
 */
function escape(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

/**
 * Writes one WebP picture with a labeled waveform and a coarse
 * spectrogram strip for every sound.
 *
 * @param {Measure[]} measures
 * @param {string} path
 * @returns {Promise<void>}
 */
async function writeSheet(measures, path) {
  const { width, margin, gutter, columns, head, card, bands } = SHEET;
  const rows = Math.ceil(measures.length / columns);
  const height = head + rows * (card.height + gutter) + margin;
  const inner = card.width - 16;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="Inter, DejaVu Sans, sans-serif">`,
    `<rect width="${width}" height="${height}" fill="#f4f4f4"/>`,
    `<text x="${margin}" y="${margin + 18}" font-size="20" font-weight="600" fill="#191919">Fuzz falling blocks: the sounds</text>`,
    `<text x="${margin}" y="${margin + 42}" font-size="13" fill="#666666">Each waveform is scaled to its own peak; its length and peak level are at the top right. Under it, the spectrum over time</text>`,
    `<text x="${margin}" y="${margin + 60}" font-size="13" fill="#666666">from 80 Hz to 10 kHz on a log scale, darker for louder. Dashed lines mark 200 Hz and 6 kHz, the edges a phone speaker plays well.</text>`,
    ...rampKey(width - margin - 220, margin + 30),
  ];
  /** @type {string[]} */
  const dashes = [];
  /** @type {import('sharp').OverlayOptions[]} */
  const overlays = [];
  for (const [index, m] of measures.entries()) {
    const left = margin + (index % columns) * (card.width + gutter);
    const top = head + Math.floor(index / columns) * (card.height + gutter);
    const waveTop = top + card.title;
    const stripTop = waveTop + card.wave + 6;
    parts.push(
      `<rect x="${left}" y="${top}" width="${card.width}" height="${card.height}" rx="8" fill="#ffffff"/>`,
      `<text x="${left + 8}" y="${top + 18}" font-size="14" font-weight="600" fill="#191919">${escape(m.name)}</text>`,
      `<text x="${left + card.width - 8}" y="${top + 18}" font-size="12" fill="#666666" text-anchor="end">${Math.round(m.length)} ms · ${m.peak.toFixed(1)} dBFS</text>`,
      `<line x1="${left + 8}" x2="${left + 8 + inner}" y1="${waveTop + card.wave / 2}" y2="${waveTop + card.wave / 2}" stroke="#d6d6d6" stroke-width="1"/>`,
      `<path d="${wavePath(m.x, left + 8, waveTop + 2, inner, card.wave - 4)}" fill="#257de0"/>`,
    );
    for (const hz of [200, 6000]) {
      const y = stripTop + bands - bandOf(hz);
      dashes.push(
        `<line x1="${left + 8}" x2="${left + 8 + inner}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#666666" stroke-width="1" stroke-dasharray="3 3" opacity="0.7"/>`,
      );
    }
    overlays.push({
      input: spectrogram(m.x, inner),
      raw: { width: inner, height: bands, channels: 3 },
      left: left + 8,
      top: stripTop,
    });
  }
  parts.push("</svg>");
  const base = await sharp()(Buffer.from(parts.join("\n")))
    .png()
    .toBuffer();
  const lines = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${dashes.join("")}</svg>`,
  );
  await sharp()(base)
    .composite([...overlays, { input: lines, left: 0, top: 0 }])
    .webp({ quality: 80 })
    .toFile(path);
}

/** @type {Record<string, Cue[]>} */
const REELS = {
  "a-row": [
    { sound: "move", at: 0.1 },
    { sound: "move", at: 0.28 },
    { sound: "move", at: 0.46 },
    { sound: "turn", at: 0.68 },
    { sound: "move", at: 0.9 },
    { sound: "drop", at: 1.15 },
    { sound: "crackle", at: 1.36 },
    { sound: "row-1", at: 1.62 },
    ...hops(1.64, 1),
    { sound: "land", at: 2.12 },
  ],
  "four-rows-and-a-chain": [
    { sound: "drop", at: 0.1 },
    { sound: "crackle", at: 0.3 },
    { sound: "row-4", at: 0.56 },
    ...hops(0.6, 1),
    { sound: "land", at: 1.2 },
    { sound: "chain", at: 1.34 },
    { sound: "crackle", at: 1.56 },
    { sound: "row-1", at: 1.82, rate: LADDER[1] },
    ...hops(1.84, 0.9),
    { sound: "land", at: 2.34 },
  ],
  "a-shake": [
    { sound: "static-full", at: 0.1 },
    { sound: "shake", at: 1 },
    ...tumbles(1.04, 0.78, 20),
    { sound: "row-2", at: 2.02 },
  ],
  "the-end": [
    { sound: "worry", at: 0.1 },
    { sound: "drop", at: 0.75 },
    { sound: "drop", at: 1.3 },
    { sound: "drop", at: 1.85 },
    { sound: "over", at: 2.35 },
    { sound: "best", at: 3.7 },
  ],
};

/**
 * Returns 8 hops 30 ms apart, each a step higher on the ladder.
 *
 * @param {number} at
 * @param {number} gain
 * @returns {Cue[]}
 */
function hops(at, gain) {
  return LADDER.map((rate, k) => ({
    sound: "hop",
    at: at + 0.03 * k,
    rate,
    gain,
  }));
}

/**
 * Returns tumbles spread over a span at seeded, uneven times, each a
 * little higher or lower and softer or louder than the last.
 *
 * @param {number} at
 * @param {number} span in seconds
 * @param {number} count
 * @returns {Cue[]}
 */
function tumbles(at, span, count) {
  let seed = 41;
  /** @type {Cue[]} */
  const out = [];
  for (let k = 0; k < count; k++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const jitter = seed / 2147483648;
    out.push({
      sound: "tumble",
      at: at + (span * (k + jitter * 0.8)) / count,
      rate: LADDER[(k * 3) % 4],
      gain: 0.6 + 0.4 * jitter,
    });
  }
  return out;
}

/**
 * Returns a reel's cues mixed on one timeline, with a little silence
 * around them, its peaks held under -3 dBFS.
 *
 * @param {Cue[]} cues
 * @param {Map<string, Float32Array>} rendered
 * @returns {Float32Array}
 */
function reel(cues, rendered) {
  /** @type {Layer[]} */
  const layers = [];
  for (const { sound, at, rate = 1, gain = 1 } of cues) {
    const x = /** @type {Float32Array} */ (rendered.get(sound));
    layers.push({ signal: rate === 1 ? x : resample(x, rate), at, gain });
  }
  const out = mix(layers);
  return limit(mix([{ signal: out }], out.length / RATE + 0.25), -3);
}

/**
 * Renders, checks and writes everything.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const failures = shapeBreaches();
  const names = Object.keys(SOUNDS).sort();
  /** @type {Measure[]} */
  const measures = [];
  for (const name of names) {
    const m = measure(name, SOUNDS[name].make());
    failures.push(...breaches(m, SOUNDS[name].make()));
    measures.push(m);
  }
  console.table(
    measures.map(
      ({ name, length, peak, rms, peakAt, centroid, high, low }) => ({
        name,
        ms: Math.round(length),
        peak: peak.toFixed(1),
        rms: rms.toFixed(1),
        peakAt: peakAt.toFixed(1),
        centroid: Math.round(centroid),
        high: percent(high),
        low: percent(low),
      }),
    ),
  );
  if (failures.length > 0) {
    console.error(`\n${failures.length} limit(s) broken; nothing written:`);
    for (const failure of failures) {
      console.error(`- ${failure}`);
    }
    process.exit(1);
  }

  const { audio, map } = sprite(measures);
  encode(audio, `${HERE}sprite.m4a`);
  writeFileSync(`${HERE}sprite.json`, await tidy(JSON.stringify(map), "json"));
  writeFileSync(`${HERE}measures.md`, await tidy(table(measures), "markdown"));
  await writeSheet(measures, `${HERE}sheet.webp`);

  const rendered = new Map(measures.map(({ name, x }) => [name, x]));
  mkdirSync(`${HERE}reels`, { recursive: true });
  for (const [name, cues] of Object.entries(REELS)) {
    const x = reel(cues, rendered);
    encode(x, `${HERE}reels/${name}.m4a`);
    console.log(`reels/${name}.m4a: ${(x.length / RATE).toFixed(2)} s`);
  }
  const kb = statSync(`${HERE}sprite.m4a`).size / 1024;
  console.log(
    `sprite.m4a: ${measures.length} sounds, ${(audio.length / RATE).toFixed(2)} s, ${kb.toFixed(1)} KiB`,
  );
}

await main();
