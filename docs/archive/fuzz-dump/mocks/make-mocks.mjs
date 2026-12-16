/**
 * Plays each scene of `scenes.mjs` in the sketch and writes what it shows:
 * a storyboard of each moment, a picture of each screen, and a clip with
 * sound of the moments that have to be seen moving.
 *
 * Run it as `node make-mocks.mjs`, or with names to make only those.
 */

/**
 * @import { Page, Rect } from './chrome.mjs'
 * @import { Scene, Screen, Spec, Step } from './scenes.mjs'
 */

import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { SOUNDS } from "../sound/sounds.mjs";
import { RATE, resample } from "../sound/synth.mjs";
import { sharp } from "../tidy.mjs";
import { openChrome } from "./chrome.mjs";
import { makePage } from "./make-page.mjs";
import { SCENES, SCREENS } from "./scenes.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const image = sharp();

/** The phone the scenes play on, in CSS px. */
const PHONE = { width: 390, height: 780 };

/** What a storyboard is drawn with. */
const BOARD = {
  page: "#0d1b2b",
  panel: "#172741",
  ink: "#e8eef6",
  faint: "#8fa3bd",
  accent: "#f6c343",
  frame: 300,
  gap: 20,
  edge: 28,
  across: 4,
  font: "Inter, 'DejaVu Sans', sans-serif",
};

/** The clips' frames a second. */
const RATE_OF_FRAMES = 30;

/** The script each press runs in the page. */
const PRESSES = /** @type {Record<string, string>} */ ({
  left: "sketch.play.keyDown('ArrowLeft', false); sketch.play.keyUp('ArrowLeft')",
  right:
    "sketch.play.keyDown('ArrowRight', false); sketch.play.keyUp('ArrowRight')",
  down: "sketch.play.keyDown('ArrowDown', false); sketch.play.keyUp('ArrowDown')",
  turn: "sketch.play.keyDown('ArrowUp', false)",
  back: "sketch.play.keyDown('z', false)",
  drop: "sketch.play.keyDown(' ', false)",
  pocket: "sketch.play.keyDown('c', false)",
  shake: "sketch.play.keyDown('s', false)",
  pause: "sketch.play.keyDown('p', false)",
});

/**
 * Opens the sketch with a board set up, the clock in this script's hands.
 *
 * @param {Page} page
 * @param {string} url The sketch's address.
 * @param {{ width: number, height: number }} size
 * @param {number} scale Device px to a CSS px.
 * @param {Spec} spec
 * @param {string} [query]
 * @returns {Promise<void>}
 */
async function setUp(page, url, size, scale, spec, query) {
  await page.size(size.width, size.height, scale, size.width < 700);
  await page.open(`${url}?manual${query ? `&${query}` : ""}`);
  await page.run(`sketch.setUp(${JSON.stringify(spec)}); sketch.advance(0)`);
}

/**
 * Runs a step that is not a picture.
 *
 * @param {Page} page
 * @param {number | string} step
 * @param {(ms: number) => Promise<void>} wait Lets time pass.
 * @returns {Promise<void>}
 */
async function act(page, step, wait) {
  if (typeof step === "number") {
    await wait(step);
  } else if (step.startsWith("js:")) {
    await page.run(`${step.slice(3)}; sketch.advance(0)`);
  } else {
    if (!(step in PRESSES)) throw new Error(`No press is named ${step}`);
    await page.run(`${PRESSES[step]}; sketch.advance(0)`);
  }
}

/**
 * Returns where the board is on the page, or the whole page.
 *
 * @param {Page} page
 * @param {'board' | 'page'} crop
 * @param {{ width: number, height: number }} size
 * @param {number} [rowsShown] How many of the board's rows to keep, from
 *   the floor up.
 * @returns {Promise<Rect>}
 */
async function part(page, crop, size, rowsShown) {
  if (crop === "page") return { x: 0, y: 0, ...size };
  /** @type {Rect} */
  const box = await page.run(
    `(() => { const r = document.getElementById('board').getBoundingClientRect();
      const v = sketch.play.view;
      const rows = v.game.rules.height + v.game.rules.sky;
      const shown = ${rowsShown ?? 0};
      const left = r.x + v.ox - v.cell * 0.4;
      const bottom = shown ? r.y + v.oy + (rows + 0.3) * v.cell : r.y + r.height;
      const top = shown ? bottom - (shown + 0.3) * v.cell : r.y;
      return { x: left, y: top, width: (v.game.rules.width + 0.8) * v.cell,
        height: bottom - top }; })()`,
  );
  const pad = rowsShown ? 0 : 6;
  const x = Math.max(0, Math.floor(box.x - pad));
  const y = Math.max(0, Math.floor(box.y - pad));
  return {
    x,
    y,
    width: Math.min(size.width, Math.ceil(box.x + box.width + pad)) - x,
    height: Math.min(size.height, Math.ceil(box.y + box.height + pad)) - y,
  };
}

/**
 * Returns text as it reads in SVG.
 *
 * @param {string} text
 * @returns {string}
 */
function escaped(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Returns text broken into lines no wider than a width, by a rough measure
 * of the letters.
 *
 * @param {string} text
 * @param {number} width In px.
 * @param {number} size The font's size.
 * @returns {string[]}
 */
function lines(text, width, size) {
  const most = Math.floor(width / (size * 0.5));
  /** @type {string[]} */
  const out = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && line.length + 1 + word.length > most) {
      out.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) out.push(line);
  return out;
}

/**
 * @typedef {object} Frame A picture of a storyboard.
 * @property {Buffer} png
 * @property {string} caption
 * @property {number} at Ms since the scene began.
 */

/**
 * Writes a scene's pictures as one storyboard: its title, then each picture
 * with its number, its time and its caption under it.
 *
 * @param {Scene} scene
 * @param {Frame[]} frames
 * @param {string} to
 * @returns {Promise<void>}
 */
async function storyboard(scene, frames, to) {
  const { frame, gap, edge } = BOARD;
  const across = Math.min(BOARD.across, frames.length);
  const down = Math.ceil(frames.length / across);
  const first = await image(frames[0].png).metadata();
  const tall = Math.round((frame * (first.height ?? 1)) / (first.width ?? 1));
  const wrapped = frames.map((f) => lines(f.caption, frame, 15));
  const captionTall = 30 + 20 * Math.max(...wrapped.map((w) => w.length));
  const top = 76;
  const cellTall = tall + captionTall + gap;
  const width = Math.max(
    edge * 2 + across * frame + (across - 1) * gap,
    edge * 2 + 620,
  );
  const height = top + down * cellTall + edge - gap;
  /** @type {string[]} */
  const text = [
    `<text x="${edge}" y="46" font-size="26" font-weight="700" fill="${BOARD.ink}">${escaped(scene.title)}</text>`,
  ];
  /** @type {{ input: Buffer, left: number, top: number }[]} */
  const placed = [];
  for (const [i, f] of frames.entries()) {
    const x = edge + (i % across) * (frame + gap);
    const y = top + Math.floor(i / across) * cellTall;
    placed.push({
      input: await image(f.png).resize(frame, tall).png().toBuffer(),
      left: x,
      top: y,
    });
    text.push(
      `<text x="${x}" y="${y + tall + 22}" font-size="13" font-weight="700" fill="${BOARD.accent}">${i + 1}<tspan dx="8" fill="${BOARD.faint}" font-weight="400">${stamp(f.at)}</tspan></text>`,
    );
    wrapped[i].forEach((line, n) => {
      text.push(
        `<text x="${x}" y="${y + tall + 44 + n * 20}" font-size="15" fill="${BOARD.ink}">${escaped(line)}</text>`,
      );
    });
  }
  const words = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="${BOARD.font}">${text.join("")}</svg>`,
  );
  await image({
    create: { width, height, channels: 3, background: BOARD.page },
  })
    .composite([...placed, { input: words, left: 0, top: 0 }])
    .webp({ quality: 86 })
    .toFile(to);
}

/**
 * Returns a time as a storyboard prints it.
 *
 * @param {number} ms
 * @returns {string}
 */
function stamp(ms) {
  return ms >= 10000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`;
}

/**
 * Plays a scene and writes its storyboard.
 *
 * @param {Page} page
 * @param {string} url
 * @param {Scene} scene
 * @returns {Promise<void>}
 */
async function makeStoryboard(page, url, scene) {
  await setUp(page, url, PHONE, 2, scene.spec, scene.query);
  const box = await part(page, scene.crop ?? "board", PHONE, scene.rowsShown);
  let clock = 0;
  /** @type {Frame[]} */
  const frames = [];
  for (const step of scene.script) {
    if (Array.isArray(step)) {
      frames.push({
        png: await page.picture(box),
        caption: step[0],
        at: clock,
      });
    } else {
      await act(page, step, async (ms) => {
        clock += ms;
        await page.run(`sketch.advance(${ms})`);
      });
    }
  }
  await storyboard(
    scene,
    frames,
    join(here, "storyboards", `${scene.name}.webp`),
  );
}

/**
 * Returns the sounds a scene asked for as one mono signal.
 *
 * @param {{ name: string, at: number, rate: number, gain: number }[]} log
 *   Each sound with the ms it starts at.
 * @param {number} ms The length to make.
 * @returns {Float32Array}
 */
function mixSounds(log, ms) {
  const out = new Float32Array(Math.ceil((ms / 1000) * RATE));
  /** @type {Map<string, Float32Array>} */
  const made = new Map();
  for (const { name, at, rate, gain } of log) {
    const key = `${name}@${rate}`;
    if (!made.has(key)) {
      if (!(name in SOUNDS)) throw new Error(`No sound is named ${name}`);
      made.set(key, resample(SOUNDS[name].make(), rate));
    }
    const samples = /** @type {Float32Array} */ (made.get(key));
    const from = Math.round((at / 1000) * RATE);
    for (let i = 0; i < samples.length && from + i < out.length; i++) {
      if (from + i >= 0) out[from + i] += samples[i] * gain;
    }
  }
  return out;
}

/**
 * Returns a mono signal as a 16-bit WAV file.
 *
 * @param {Float32Array} x
 * @returns {Buffer}
 */
function wav(x) {
  const out = Buffer.alloc(44 + x.length * 2);
  out.write("RIFF", 0);
  out.writeUInt32LE(36 + x.length * 2, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) {
    out.writeInt16LE(
      Math.round(Math.max(-1, Math.min(1, x[i])) * 32767),
      44 + i * 2,
    );
  }
  return out;
}

/**
 * Plays a scene a frame at a time and writes it as a clip with its sound.
 *
 * @param {Page} page
 * @param {string} url
 * @param {Scene} scene
 * @param {string} scratch A folder for the sound on its way in.
 * @returns {Promise<void>}
 */
async function makeClip(page, url, scene, scratch) {
  await setUp(page, url, PHONE, 1, scene.spec, scene.query);
  const box = await part(page, scene.crop ?? "board", PHONE, scene.rowsShown);
  box.width -= box.width % 2;
  box.height -= box.height % 2;
  const began = Number(
    await page.run("sketch.soundLog.length = 0; sketch.play.clock"),
  );
  const to = join(here, "clips", `${scene.name}.mp4`);
  const sound = join(scratch, `${scene.name}.wav`);
  /** @type {Buffer[]} */
  const frames = [];
  const tick = 1000 / RATE_OF_FRAMES;
  let owed = 0;
  /**
   * Lets time pass, a frame at a time.
   *
   * @param {number} ms
   * @returns {Promise<void>}
   */
  const wait = async (ms) => {
    owed += ms;
    while (owed >= tick) {
      owed -= tick;
      await page.run(`sketch.advance(${tick})`);
      frames.push(await page.picture(box));
    }
  };
  await wait(500);
  for (const step of scene.script) {
    if (!Array.isArray(step)) await act(page, step, wait);
  }
  await wait(900);
  /** @type {{ name: string, at: number, rate: number, gain: number }[]} */
  const log = await page.run("sketch.soundLog");
  const length = (frames.length * 1000) / RATE_OF_FRAMES;
  await writeFile(
    sound,
    wav(
      mixSounds(
        log.map((s) => ({ ...s, at: s.at - began })),
        length,
      ),
    ),
  );
  const ffmpeg = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      String(RATE_OF_FRAMES),
      "-i",
      "-",
      "-i",
      sound,
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "24",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "96k",
      "-movflags",
      "+faststart",
      "-fflags",
      "+bitexact",
      "-flags:v",
      "+bitexact",
      "-flags:a",
      "+bitexact",
      to,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = new Promise((resolve, reject) => {
    ffmpeg.on("exit", (code) =>
      code === 0 ? resolve(undefined) : reject(new Error(`ffmpeg ${code}`)),
    );
  });
  for (const frame of frames) {
    if (!ffmpeg.stdin.write(frame)) {
      await new Promise((resolve) => ffmpeg.stdin.once("drain", resolve));
    }
  }
  ffmpeg.stdin.end();
  await done;
}

/**
 * Plays a screen's script and writes the whole page as a picture.
 *
 * @param {Page} page
 * @param {string} url
 * @param {Screen} screen
 * @returns {Promise<void>}
 */
async function makeScreen(page, url, screen) {
  await setUp(page, url, screen, 2, screen.spec, screen.query);
  for (const step of screen.script) {
    if (Array.isArray(step)) continue;
    await act(page, step, async (ms) => {
      await page.run(`sketch.advance(${ms})`);
    });
  }
  await image(await page.picture())
    .webp({ quality: 88 })
    .toFile(join(here, "screens", `${screen.name}.webp`));
}

const only = process.argv.slice(2);
/**
 * Returns whether a name was asked for.
 *
 * @param {string} name
 * @returns {boolean}
 */
const wanted = (name) => only.length === 0 || only.includes(name);

const url = pathToFileURL(await makePage()).href;
for (const folder of ["storyboards", "screens", "clips"]) {
  await mkdir(join(here, folder), { recursive: true });
}
const scratch = await mkdtemp(join(tmpdir(), "fuzz-mocks-"));
const page = await openChrome();
try {
  for (const scene of SCENES.filter((s) => wanted(s.name))) {
    await makeStoryboard(page, url, scene);
    if (scene.clip) await makeClip(page, url, scene, scratch);
    console.log(scene.name);
  }
  for (const screen of SCREENS.filter((s) => wanted(s.name))) {
    await makeScreen(page, url, screen);
    console.log(screen.name);
  }
} finally {
  await page.close();
  await rm(scratch, { recursive: true, force: true });
}
