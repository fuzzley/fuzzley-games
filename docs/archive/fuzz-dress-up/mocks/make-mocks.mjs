/**
 * Draws the mocks from scratch: the still screens, a storyboard for every
 * story and a clip with sound for the stories that have one. Every frame is
 * the sketch's own game played by a script, drawn by the sketch's own
 * renderer, with the sounds the game cues.
 *
 * Run it as `node docs/archive/fuzz-dress-up/mocks/make-mocks.mjs`, with
 * `screens`, `storyboards` or `clips` after it to draw only those.
 */

/**
 * @import { Cue, Game } from "../sketch/room/game.mjs"
 * @import { Story } from "./stories.mjs"
 */

import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { svg, text } from "../art/kit.mjs";
import { act, release, roomOf } from "../sketch/room/game.mjs";
import {
  SHAPES,
  drawScreen,
  layoutOf,
  shelfOf,
} from "../sketch/room/screen.mjs";
import { TRIMS } from "../sketch/room/trim.mjs";
import { render } from "../sound/sounds.mjs";
import { SCREENS, STORIES } from "./stories.mjs";

const sharp = createRequire(new URL("../../../../frontend/", import.meta.url))(
  "sharp",
);
const HERE = fileURLToPath(new URL(".", import.meta.url));

const RATE = 44100;
const FPS = 30;

/**
 * Renders an SVG to pixels a number of times its own size.
 *
 * @param {string} drawing
 * @param {number} times
 * @returns {import("sharp").Sharp}
 */
function pixels(drawing, times) {
  return sharp(Buffer.from(drawing), { density: 72 * times });
}

/**
 * Draws a finger's touch over a screen: a ring that fades once it lifts.
 *
 * @param {string} drawing The screen, as an SVG.
 * @param {{x: number, y: number, at: number, until: number} | undefined} touch
 * @param {number} now
 * @returns {string}
 */
function withTouch(drawing, touch, now) {
  if (!touch || now < touch.at) return drawing;
  const fade =
    now <= touch.until ? 1 : Math.max(0, 1 - (now - touch.until) / 320);
  if (fade <= 0) return drawing;
  const ring =
    `<circle cx="${touch.x}" cy="${touch.y}" r="${22 + 8 * (1 - fade)}" fill="#ffffff" opacity="${0.22 * fade}"/>` +
    `<circle cx="${touch.x}" cy="${touch.y}" r="11" fill="#ffffff" opacity="${0.5 * fade}"/>`;
  return drawing.replace(/<\/svg>$/, ring + "</svg>");
}

/**
 * Begins playing a story, to be asked for its screen at one time after
 * another, each no earlier than the last.
 *
 * @param {Story} story
 * @returns {{game: Game, cues: Cue[], at: (ms: number) => string}}
 */
function playStory(story) {
  const game = story.start();
  /** @type {Cue[]} */
  const cues = [];
  /** @type {{x: number, y: number, at: number, until: number} | undefined} */
  let touch;
  let next = 0;
  /** @param {number} now */
  const tapUpTo = (now) => {
    while (next < story.taps.length && story.taps[next][0] <= now) {
      const [at, tapped] = story.taps[next++];
      if (tapped === "release") {
        cues.push(...release(game, at));
        if (touch) touch = { ...touch, until: at };
        continue;
      }
      let name = tapped;
      if (tapped.startsWith("tile=")) {
        const id = tapped.slice(5);
        const index = shelfOf(roomOf(game, at)).findIndex(
          (tile) => tile.id === id,
        );
        if (index < 0)
          throw new Error(`${story.id}: no ${id} on the open shelf`);
        const { grid } = layoutOf(game.shape);
        const page = Math.floor(index / (grid.cols * grid.rows));
        if (page !== game.page) act(game, `page:${page}`, at);
        name = `tile:${index}`;
      }
      const hit = drawScreen(roomOf(game, at)).hits.find((h) => h.act === name);
      if (!hit) throw new Error(`${story.id}: nothing to tap for ${tapped}`);
      touch = {
        x: hit.x + hit.w / 2,
        y: hit.y + hit.h / 2,
        at,
        until: name === "doll" ? Infinity : at + 60,
      };
      cues.push(...act(game, name, at));
    }
  };
  return {
    game,
    cues,
    at: (ms) => {
      tapUpTo(ms);
      return withTouch(drawScreen(roomOf(game, ms)).svg, touch, ms);
    },
  };
}

/**
 * Draws the still screens, and one sheet of 4 of them side by side.
 *
 * @returns {Promise<string[]>} What was written.
 */
async function drawScreens() {
  await mkdir(`${HERE}screens`, { recursive: true });
  /** @type {string[]} */
  const written = [];
  for (const [name, start] of Object.entries(SCREENS)) {
    const game = start();
    const { svg: drawing } = drawScreen(roomOf(game, 1000));
    await pixels(drawing, game.shape === "phone" ? 2 : 1.25)
      .webp({ quality: 86 })
      .toFile(`${HERE}screens/${name}.webp`);
    written.push(`screens/${name}.webp`);
  }
  const four = [
    "house-phone-dark",
    "decorating-phone-dark",
    "request-phone-dark",
    "room-phone-light",
  ];
  const { w, h } = SHAPES.phone;
  const gap = 24;
  const tiles = await Promise.all(
    four.map(async (name, i) => {
      const { svg: drawing } = drawScreen(roomOf(SCREENS[name](), 1000));
      return {
        input: await pixels(drawing, 1.4)
          .resize(Math.round(w * 1.4))
          .png()
          .toBuffer(),
        left: Math.round(gap + i * (w * 1.4 + gap)),
        top: gap,
      };
    }),
  );
  await sharp({
    create: {
      width: Math.round(gap + four.length * (w * 1.4 + gap)),
      height: Math.round(h * 1.4 + gap * 2),
      channels: 3,
      background: "#060d18",
    },
  })
    .composite(tiles)
    .webp({ quality: 84 })
    .toFile(`${HERE}overview.webp`);
  written.push("overview.webp");
  written.push(await drawDecoration());
  return written;
}

/**
 * Draws 3 screens at each strength of decoration, side by side, so the
 * strengths can be told apart.
 *
 * @returns {Promise<string>} What was written.
 */
async function drawDecoration() {
  const shown = [
    "request-phone-dark",
    "house-first-visit-phone-light",
    "done-phone-dark",
  ];
  const heads = {
    plain: "None",
    stitched: "Some, as every other mock is drawn",
    fancy: "More",
  };
  const { w, h } = SHAPES.phone;
  const times = 1.5;
  const gap = 24;
  const top = 64;
  const width = Math.round(gap + TRIMS.length * (w * times + gap));
  const height = Math.round(top + shown.length * (h * times + gap));
  const tiles = [];
  for (const [row, name] of shown.entries()) {
    for (const [col, trim] of TRIMS.entries()) {
      const game = { ...SCREENS[name](), trim };
      const { svg: drawing } = drawScreen(roomOf(game, 1000));
      tiles.push({
        input: await pixels(drawing, times)
          .resize(Math.round(w * times))
          .png()
          .toBuffer(),
        left: Math.round(gap + col * (w * times + gap)),
        top: Math.round(top + row * (h * times + gap)),
      });
    }
  }
  const labels = svg(
    width,
    top,
    TRIMS.map((trim, col) =>
      text(gap + col * (w * times + gap), 44, heads[trim], 30, "#e4eef8", {
        weight: 700,
      }),
    ).join(""),
  );
  await sharp({
    create: { width, height, channels: 3, background: "#060d18" },
  })
    .composite([{ input: Buffer.from(labels), left: 0, top: 0 }, ...tiles])
    .webp({ quality: 84 })
    .toFile(`${HERE}decoration.webp`);
  return "decoration.webp";
}

/**
 * Draws a story's storyboard: its shots side by side, each with its time
 * and its caption.
 *
 * @param {Story} story
 * @returns {Promise<string>} What was written.
 */
async function drawStoryboard(story) {
  const play = playStory(story);
  const { w, h } = SHAPES[play.game.shape];
  const scale = 300 / w;
  const tileW = 300;
  const tileH = Math.round(h * scale);
  const gap = 18;
  const top = 58;
  const foot = 78;
  const width = gap + story.shots.length * (tileW + gap);
  const height = top + tileH + foot;
  const page = "#060d18";
  let words = text(gap, 37, story.title, 24, "#e4eef8", { weight: 700 });
  /** @type {{input: Buffer, left: number, top: number}[]} */
  const tiles = [];
  for (const [i, [at, caption]] of story.shots.entries()) {
    const left = gap + i * (tileW + gap);
    tiles.push({
      input: await pixels(play.at(at), scale * 1.0001)
        .resize(tileW, tileH, { fit: "fill" })
        .png()
        .toBuffer(),
      left,
      top,
    });
    words += text(
      left,
      top + tileH + 24,
      `${(at / 1000).toFixed(2)} s`,
      12.5,
      "#93a6bf",
      {
        weight: 600,
      },
    );
    captionLines(caption, 40).forEach((line, row) => {
      words += text(
        left + 54,
        top + tileH + 24 + row * 18,
        line,
        13.5,
        "#e4eef8",
      );
    });
  }
  const sheet = await pixels(
    svg(
      width,
      height,
      `<rect width="${width}" height="${height}" fill="${page}"/>` + words,
    ),
    1,
  )
    .png()
    .toBuffer();
  await sharp(sheet)
    .composite(tiles)
    .webp({ quality: 82 })
    .toFile(`${HERE}storyboards/${story.id}.webp`);
  return `storyboards/${story.id}.webp`;
}

/**
 * Splits a caption into lines of about a number of letters.
 *
 * @param {string} caption
 * @param {number} letters
 * @returns {string[]}
 */
function captionLines(caption, letters) {
  /** @type {string[]} */
  const lines = [];
  let line = "";
  for (const word of caption.split(" ")) {
    if (line && (line + " " + word).length > letters) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  return line ? [...lines, line] : lines;
}

/**
 * Mixes a story's cues into one track.
 *
 * @param {Cue[]} cues
 * @param {number} ms The track's length.
 * @returns {Float32Array}
 */
function mixCues(cues, ms) {
  const track = new Float32Array(Math.ceil((ms / 1000) * RATE));
  for (const cue of cues) {
    if (!("name" in cue)) continue;
    const sound = render(cue.name, RATE);
    const cut = cues.find(
      (c) => "stop" in c && c.stop === cue.name && c.at >= cue.at,
    );
    const keep = cut
      ? Math.round(((cut.at - cue.at) / 1000) * RATE)
      : sound.length;
    const tail = Math.round(0.06 * RATE);
    const from = Math.round((cue.at / 1000) * RATE);
    for (let i = 0; i < Math.min(sound.length, keep + tail); i++) {
      if (from + i >= track.length) break;
      const fade = i < keep ? 1 : 1 - (i - keep) / tail;
      track[from + i] += sound[i] * fade;
    }
  }
  return track.map((sample) => Math.tanh(sample * 0.95));
}

/**
 * Packs a track as a 16-bit mono WAV file.
 *
 * @param {Float32Array} track
 * @returns {Buffer}
 */
function wavOf(track) {
  const file = Buffer.alloc(44 + track.length * 2);
  file.write("RIFF", 0);
  file.writeUInt32LE(36 + track.length * 2, 4);
  file.write("WAVEfmt ", 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(RATE, 24);
  file.writeUInt32LE(RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36);
  file.writeUInt32LE(track.length * 2, 40);
  track.forEach((sample, i) => {
    file.writeInt16LE(
      Math.round(Math.max(-1, Math.min(1, sample)) * 32767),
      44 + i * 2,
    );
  });
  return file;
}

/**
 * Films a story as a clip with its sounds.
 *
 * @param {Story} story
 * @param {string} scratch A folder for the track on its way into the clip.
 * @returns {Promise<string>} What was written.
 */
async function filmClip(story, scratch) {
  const length = story.clip ?? 0;
  const play = playStory(story);
  const { w, h } = SHAPES[play.game.shape];
  const times = play.game.shape === "phone" ? 1.5 : 1;
  const width = Math.floor((w * times) / 2) * 2;
  const height = Math.floor((h * times) / 2) * 2;
  const frames = Math.ceil((length / 1000) * FPS);
  const silent = join(scratch, `${story.id}.mp4`);
  const video = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-s",
      `${width}x${height}`,
      "-r",
      String(FPS),
      "-i",
      "pipe:0",
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "25",
      "-pix_fmt",
      "yuv420p",
      silent,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const closed = new Promise((resolve, reject) => {
    video.on("close", (code) =>
      code === 0 ? resolve(code) : reject(new Error(`ffmpeg ${code}`)),
    );
  });
  for (let i = 0; i < frames; i++) {
    const frame = await pixels(play.at((i * 1000) / FPS), times)
      .resize(width, height, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer();
    if (!video.stdin.write(frame))
      await new Promise((drained) => video.stdin.once("drain", drained));
  }
  video.stdin.end();
  await closed;
  const track = join(scratch, `${story.id}.wav`);
  await writeFile(track, wavOf(mixCues(play.cues, length)));
  const mux = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-i",
      silent,
      "-i",
      track,
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "80k",
      "-movflags",
      "+faststart",
      `${HERE}clips/${story.id}.mp4`,
    ],
    { stdio: "inherit" },
  );
  await new Promise((resolve, reject) => {
    mux.on("close", (code) =>
      code === 0 ? resolve(code) : reject(new Error(`ffmpeg ${code}`)),
    );
  });
  return `clips/${story.id}.mp4`;
}

/**
 * Draws what was asked for, or everything.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const asked = process.argv.slice(2);
  const wants = (/** @type {string} */ kind) =>
    !asked.length || asked.includes(kind);
  /** @type {string[]} */
  const written = [];
  if (wants("screens")) {
    await rm(`${HERE}screens`, { recursive: true, force: true });
    written.push(...(await drawScreens()));
  }
  if (wants("storyboards")) {
    await rm(`${HERE}storyboards`, { recursive: true, force: true });
    await mkdir(`${HERE}storyboards`);
    for (const story of STORIES) written.push(await drawStoryboard(story));
  }
  if (wants("clips")) {
    await rm(`${HERE}clips`, { recursive: true, force: true });
    await mkdir(`${HERE}clips`);
    const scratch = await mkdtemp(join(tmpdir(), "house-of-loom-"));
    for (const story of STORIES.filter((s) => s.clip)) {
      written.push(await filmClip(story, scratch));
    }
    await rm(scratch, { recursive: true, force: true });
  }
  console.log(
    `Wrote ${written.length} files:\n${written.map((f) => `  ${f}`).join("\n")}`,
  );
}

await main();
