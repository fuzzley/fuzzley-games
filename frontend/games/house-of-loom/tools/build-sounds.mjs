#!/usr/bin/env node
/**
 * Builds Liana's House of Loom's sounds from their recipes, the same bytes
 * every run.
 *
 *   yarn build:sounds
 *
 * The recipes are built on `@fz/dev/synth`, one module per sound group in
 * tools/sounds/, with shared voices in tools/sounds/voices.mjs. Each sound is
 * heard in the small room, its rumble and highs cut, fitted to its length,
 * faded in and out, and leveled under the shared peak.
 *
 * `@fz/dev/sounds`' `runSoundBuild()` does the rest: it writes each sound as
 * a WAV into tools/sounds/wav/, which git ignores, packs them into one
 * sprite, in the design's order, and with ffmpeg on the path encodes it into
 * src/scene/sounds/, beside its map and its WAV's digest.
 * `tools/build-sounds.spec.ts` holds each sound to the pinned measures in
 * `tools/sounds/measures.json`, and the shipped sprite to the recipes as
 * they are.
 */
import { join } from "node:path";
import { runSoundBuild } from "@fz/dev/sounds";
import { SR, dB, filter, fit, gain } from "@fz/dev/synth";
import { RECIPES as ANSWERS } from "./sounds/answers.mjs";
import { RECIPES as FUR } from "./sounds/fur.mjs";
import { RECIPES as HOUSE } from "./sounds/house.mjs";
import { RECIPES as INTERFACE } from "./sounds/interface.mjs";
import { RECIPES as PICTURE } from "./sounds/picture.mjs";
import { RECIPES as REACTIONS } from "./sounds/reactions.mjs";
import { RECIPES as REQUESTS } from "./sounds/requests.mjs";
import { room, swelled } from "./sounds/voices.mjs";
import { RECIPES as WEARING } from "./sounds/wearing.mjs";

/** @import { Printer } from "@fz/dev/script" */
/** @import { BuiltSprite, RunProgram } from "@fz/dev/sounds" */
/** @import { Signal } from "@fz/dev/synth" */

// What the spec holds the shipped sprite to: the sprite the recipes make,
// and the file and the form of its WAV's digest.
export {
  SPRITE_DIGEST,
  spriteDigestOf as digestOf,
  builtSpriteOf as spriteOf,
} from "@fz/dev/sounds";

/**
 * A sound, as its group's module describes it.
 *
 * @typedef {object} Recipe
 * @property {string} name Its name in the sprite, one of the view's `SOUND_NAMES`.
 * @property {number} seconds How long it lasts, finished.
 * @property {number} rms Its level over its whole length, in dB below full scale, which it is brought to where the shared peak allows.
 * @property {number} [room] The room's level under it, as a multiple of the shared one, 1 unless given.
 * @property {() => Signal} make Returns its samples, dry, at any level.
 */

/**
 * Says what the build renders and where, each the build's own unless a
 * spec hands it another.
 *
 * @typedef {object} BuildPlaces
 * @property {readonly Recipe[]} [recipes]
 * @property {string} [wavFolder]
 * @property {string} [spriteFolder]
 * @property {RunProgram} [runFfmpeg] Runs ffmpeg, which encodes the sprite.
 */

/**
 * Describes the sprite: its sounds packed, with their map, and its WAV.
 *
 * @typedef {BuiltSprite} Sprite
 */

/**
 * Says where the build prints, as well as what it renders and where.
 *
 * @typedef {Partial<Printer> & BuildPlaces} BuildIo
 */

/**
 * Every recipe, in the order the sprite holds them, the design's.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  ...INTERFACE,
  ...WEARING,
  ...FUR,
  ...REACTIONS,
  ...REQUESTS,
  ...PICTURE,
  ...HOUSE,
  ...ANSWERS,
];

/** Where the WAVs are written, which git ignores. */
const WAV_FOLDER = join(import.meta.dirname, "sounds/wav");

/** Where the game's sprite, its map and its WAV's digest ship. */
export const SPRITE_FOLDER = join(import.meta.dirname, "../src/scene/sounds");

/** The loudest sample any sound may reach, in dB below full scale. */
const PEAK = -3.5;

/** Under this, in Hz, a sound's rumble is cut. */
const RUMBLE_HZ = 90;

/** Over this, in Hz, a sound's highs are cut, steeply: the whole family is dark. */
const TOP_HZ = 4800;

/** How long a sound's start fades in, in seconds, so it never clicks. */
const FADE_IN = 0.003;

/** The longest a sound's end fades out, in seconds; a short one fades over its last quarter. */
const FADE_OUT = 0.03;

/**
 * Returns a sound scaled to a level over its whole length, or less, where
 * that would take its loudest sample past a peak, each in dB below full
 * scale.
 *
 * @param {Signal} x
 * @param {number} rms
 * @param {number} peak
 * @returns {Signal}
 */
export function leveled(x, rms, peak) {
  let loudest = 0;
  let energy = 0;
  for (const v of x) {
    loudest = Math.max(loudest, Math.abs(v));
    energy += v * v;
  }
  if (!(loudest > 0 && Number.isFinite(loudest))) {
    throw new Error("A sound is silent or not a number.");
  }
  const byLevel = dB(rms) / Math.sqrt(energy / x.length);
  return gain(x, Math.min(byLevel, dB(peak) / loudest));
}

/**
 * Returns a sound with its rumble cut by a one-pole high-pass, 6 dB an
 * octave under {@link RUMBLE_HZ}, as gentle as the design's, which keeps
 * the lowest notes' fundamentals.
 *
 * @param {Signal} x
 * @returns {Signal}
 */
function lean(x) {
  const step = 1 - Math.exp((-2 * Math.PI * RUMBLE_HZ) / SR);
  let low = 0;
  return x.map((v) => {
    low += step * (v - low);
    return v - low;
  });
}

/**
 * Returns a recipe's sound, finished: heard in the small room, its rumble
 * and its highs cut, cut to its length, its ends faded so it starts and
 * ends at zero, and brought to its level under {@link PEAK}.
 *
 * @param {Recipe} recipe
 * @returns {Signal}
 */
export function finished({ seconds, rms, room: wet = 1, make }) {
  const roomy = lean(room(make(), wet));
  // A fourth-order Butterworth low-pass, as two two-pole stages.
  const dull = filter(filter(roomy, "lp", TOP_HZ, 0.54), "lp", TOP_HZ, 1.31);
  const whole = swelled(
    fit(dull, seconds),
    FADE_IN,
    Math.min(FADE_OUT, seconds / 4),
  );
  return leveled(whole, rms, PEAK);
}

/**
 * Builds the game's sounds from its recipes with `runSoundBuild()`, or
 * prints the script's usage, and returns the code to exit with: 0, or 2 for
 * a command line it can't read, having written nothing. It throws where an
 * encode fails, having changed none of the game's sounds.
 *
 * @param {readonly string[]} args
 * @param {BuildIo} [io]
 * @returns {Promise<number>}
 */
export function run(
  args,
  {
    recipes = RECIPES,
    wavFolder = WAV_FOLDER,
    spriteFolder = SPRITE_FOLDER,
    ...io
  } = {},
) {
  return runSoundBuild(args, {
    ...io,
    recipes,
    finish: finished,
    wavFolder,
    spriteFolder,
  });
}

if (import.meta.main) process.exitCode = await run(process.argv.slice(2));
