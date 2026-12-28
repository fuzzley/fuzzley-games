/**
 * Makes the design's sounds: one sprite of them all, where each begins and
 * ends in it, what each measures, and a sheet that shows their shapes.
 *
 * Run it as `node sound/make-sounds.mjs`. It needs `ffmpeg` on the path.
 */

import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PALETTES } from "../art/fuzz.mjs";
import { text, webp } from "../art/picture.mjs";
import { tidy } from "../tidy.mjs";
import { SOUNDS } from "./sounds.mjs";
import { RATE, measure, render } from "./synth.mjs";

const here = dirname(fileURLToPath(import.meta.url));

/** The silence between two sounds in the sprite, in seconds. */
const GAP = 0.12;

const made = SOUNDS.map((sound, index) => {
  const samples = render(sound.recipe, index + 1);
  return { ...sound, samples, measure: measure(samples) };
});

// The sprite: every sound in a row, with where each one is.
/** @type {Record<string, [number, number]>} */
const places = {};
let length = 0;
for (const sound of made) {
  places[sound.name] = [Math.round((1000 * length) / RATE), sound.measure.ms];
  length += sound.samples.length + Math.round(GAP * RATE);
}
const sprite = new Float32Array(length);
let at = 0;
for (const sound of made) {
  sprite.set(sound.samples, at);
  at += sound.samples.length + Math.round(GAP * RATE);
}

/**
 * Returns samples as the bytes of a WAV file, 16 bits and one channel.
 *
 * @param {Float32Array} samples
 * @returns {Buffer}
 */
function wav(samples) {
  const out = Buffer.alloc(44 + samples.length * 2);
  out.write("RIFF", 0);
  out.writeUInt32LE(36 + samples.length * 2, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, index) => {
    out.writeInt16LE(
      Math.round(32767 * Math.max(-1, Math.min(1, sample))),
      44 + index * 2,
    );
  });
  return out;
}

const loose = join(here, "sprite.wav");
writeFileSync(loose, wav(sprite));
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-i",
  loose,
  "-c:a",
  "aac",
  "-b:a",
  "96k",
  "-ac",
  "1",
  join(here, "sprite.m4a"),
]);
rmSync(loose);
writeFileSync(
  join(here, "sprite.json"),
  await tidy(JSON.stringify(places), "sprite.json"),
);

// What each sound measures, and the checks the design asks of them.
const byName = new Map(made.map((sound) => [sound.name, sound]));
/**
 * Returns the loudness of a sound by its name.
 *
 * @param {string} name
 * @returns {number}
 */
function loudness(name) {
  const sound = byName.get(name);
  if (!sound) throw new Error(`no sound called ${name}`);
  return sound.measure.loudness;
}
const loudest = made.reduce((a, b) =>
  a.measure.loudness > b.measure.loudness ? a : b,
);
const constant = made.filter((sound) => sound.often === "all the time");
const rare = made.filter((sound) => sound.often === "rarely");
const checks = [
  [
    "No sound's peak is over 1 decibel under full.",
    made.every((sound) => sound.measure.peak <= -1),
  ],
  ["The loudest sound is the jolt, which is rare.", loudest.name === "jolt"],
  [
    "The spark, which plays all the time, is at least 6 decibels under every wake.",
    constant.every((sound) =>
      made
        .filter((other) => other.name.startsWith("wake"))
        .every((other) => sound.measure.loudness <= other.measure.loudness - 6),
    ),
  ],
  [
    "Each rung of the wake ladder is as loud as the first, within 2 decibels.",
    made
      .filter((sound) => sound.name.startsWith("wake"))
      .every(
        (sound) => Math.abs(sound.measure.loudness - loudness("wake-1")) <= 2,
      ),
  ],
  [
    "Every sound has at least half its energy from 300 to 5,000 hertz.",
    made.every((sound) => sound.measure.phone >= 0.5),
  ],
  [
    "No sound that plays often is over half a second long.",
    made
      .filter((sound) => sound.often !== "rarely")
      .every((sound) => sound.measure.ms <= 500),
  ],
  [
    "The end of a game is the longest sound, and under 2 seconds.",
    made.every((sound) => sound.measure.ms <= loudnessLength("over")) &&
      loudnessLength("over") < 2000,
  ],
];

/**
 * Returns the length of a sound by its name, in milliseconds.
 *
 * @param {string} name
 * @returns {number}
 */
function loudnessLength(name) {
  return byName.get(name)?.measure.ms ?? 0;
}

const size = (await import("node:fs")).statSync(join(here, "sprite.m4a")).size;
let page = "# What the sounds measure\n\n";
page += `Written by \`node sound/make-sounds.mjs\`. The ${made.length} sounds are made from the recipes in [sounds.mjs](sounds.mjs) by [synth.mjs](synth.mjs), with no recording behind any of them. The sprite, [sprite.m4a](sprite.m4a), is ${(length / RATE).toFixed(1)} seconds and ${Math.round(size / 1024)} KB, and [sprite.json](sprite.json) says where each sound begins in it and how long it is, in milliseconds.\n\n`;
page +=
  "Nobody has listened to them. The numbers say how long and how loud each is, not whether it sounds right.\n\n";
page +=
  "| Sound | When | How often | Length, ms | Peak, dB | Loudness, dB | Centered on, Hz | Share a phone plays |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n";
for (const sound of made) {
  const m = sound.measure;
  page += `| ${sound.name} | ${sound.when} | ${sound.often} | ${m.ms} | ${m.peak} | ${m.loudness} | ${m.middle.toLocaleString("en-US")} | ${Math.round(m.phone * 100)}% |\n`;
}
page += "\n## Checks\n\n| Check | Holds |\n| --- | --- |\n";
for (const [words, holds] of checks)
  page += `| ${words} | ${holds ? "Yes" : "**No**"} |\n`;
page += `\nRare sounds: ${rare.map((sound) => sound.name).join(", ")}.\n`;
writeFileSync(join(here, "measures.md"), await tidy(page, "measures.md"));

// The sheet: each sound's shape, drawn from its samples.
{
  const palette = PALETTES.midnight;
  const columns = 4;
  const cellW = 300;
  const cellH = 108;
  const rows = Math.ceil(made.length / columns);
  const width = 40 + columns * cellW;
  const height = 96 + rows * cellH;
  let inner = text(32, 52, `The ${made.length} sounds`, palette.text, 26, {
    weight: 700,
  });
  made.forEach((sound, index) => {
    const x = 32 + (index % columns) * cellW;
    const y = 84 + Math.floor(index / columns) * cellH;
    const boxW = cellW - 24;
    inner += `<rect x="${x}" y="${y}" width="${boxW}" height="56" rx="10" fill="${palette.sky}"/>`;
    // 1 pixel is 4 milliseconds, so the shapes can be told apart by length.
    const bars = Math.min(boxW - 12, Math.ceil(sound.measure.ms / 4));
    let path = "";
    for (let bar = 0; bar < bars; bar++) {
      const from = Math.floor((bar * 4 * RATE) / 1000);
      const to = Math.min(
        sound.samples.length,
        from + Math.floor((4 * RATE) / 1000),
      );
      let peak = 0;
      for (let sample = from; sample < to; sample++)
        peak = Math.max(
          peak,
          Math.abs(/** @type {number} */ (sound.samples[sample])),
        );
      const tall = Math.max(0.5, peak * 25);
      path += `M${x + 6 + bar} ${(y + 28 - tall).toFixed(1)}V${(y + 28 + tall).toFixed(1)}`;
    }
    inner += `<path d="${path}" stroke="${sound.often === "rarely" ? palette.static : palette.fur.s}" stroke-width="1" fill="none"/>`;
    inner += text(x, y + 76, sound.name, palette.text, 14, { weight: 600 });
    inner += text(
      x + boxW,
      y + 76,
      `${sound.measure.ms} ms, ${sound.measure.loudness} dB`,
      palette.muted,
      12,
      { anchor: "end" },
    );
  });
  await webp(join(here, "sheet.webp"), width, height, inner, palette.page, 1.5);
}

const failed = checks.filter(([, holds]) => !holds);
console.log(
  `wrote ${made.length} sounds, ${(length / RATE).toFixed(1)} s, ${Math.round(size / 1024)} KB`,
);
for (const [words] of failed) console.log(`does not hold: ${words}`);
if (failed.length > 0) process.exitCode = 1;
