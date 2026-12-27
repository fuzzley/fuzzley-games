#!/usr/bin/env node
/**
 * Builds Fuzz Flux's sounds from their recipes, the same bytes every run.
 *
 *   yarn build:sounds
 *
 * The recipes are built on `@fz/dev/synth`, a module of them for each part of
 * play in tools/sounds/, with what they share in tools/sounds/voices.mjs; a
 * sound that climbs the ladder is made at a few of its rungs
 * (tools/sounds/ladder.mjs). Each sound is finished by centering, bringing it
 * to its peak, cutting its tail once it has died away under -52 dB and fading
 * out, and fading in its start.
 *
 * `@fz/dev/sounds`' `runSoundBuild()` does the rest: it writes each sound as
 * a WAV into tools/sounds/wav/, which git ignores, packs them into one
 * sprite, in the view's order, and with ffmpeg on the path encodes it into
 * src/scene/sounds/, beside its map and its WAV's digest.
 * `tools/build-sounds.spec.ts` holds each base sound to its pinned measures
 * in `tools/sounds/measures.mjs`, each rung of the ladder to the length and
 * the band of the sound made at its own pitch, and the shipped sprite to the
 * recipes as they are.
 */
import { join } from "node:path";
import { runSoundBuild } from "@fz/dev/sounds";
import { SR, centered, dB, fade, normalize } from "@fz/dev/synth";
import { RECIPES as BOARD } from "./sounds/board.mjs";
import { RECIPES as LEVEL } from "./sounds/level.mjs";
import { RECIPES as MOVE, NOTE, POP } from "./sounds/move.mjs";
import { RECIPES as SPECIALS, ZAP } from "./sounds/specials.mjs";

/** @import { Encoding, SoundBuild } from "@fz/dev/sounds" */
/** @import { Signal } from "@fz/dev/synth" */
/** @import { LadderedRecipe } from "./sounds/ladder.mjs" */

/**
 * A sound, as its part of play's module describes it.
 *
 * @typedef {object} Recipe
 * @property {string} name Its name in the sprite, one of the view's `SOUNDS`.
 * @property {number} peak Its loudest sample, in dB below full scale.
 * @property {number} [fadeOut] How long its end fades out, in seconds, 12 ms unless given.
 * @property {() => Signal} make Returns its samples, at any level.
 */

/**
 * The sounds that climb the ladder, each made at any rung, in the order
 * the view's `LADDERED` names them.
 *
 * @type {readonly LadderedRecipe[]}
 */
export const LADDERED_RECIPES = [NOTE, POP, ZAP];

/**
 * How the sprite is encoded: Vorbis at quality 5, and AAC at 72 kb/s (96 kb/s
 * would push its 28 seconds past the game's 300 KB budget).
 *
 * @type {Encoding}
 */
const SPRITE_ENCODING = { vorbis: 5, aac: "72k" };

/** The level, in dB below full scale, under which a sound's tail is cut. */
const TAIL_FLOOR = -52;

/** How long a sound's start fades in, in seconds, so it never clicks. */
const FADE_IN = 0.0015;

/** How long a sound's end fades out, in seconds, unless its recipe says. */
const FADE_OUT = 0.012;

/**
 * Returns a recipe's sound, finished: centered, its start faded in, brought
 * to its peak, and its tail cut where it last passes {@link TAIL_FLOOR},
 * then faded out.
 *
 * @param {Recipe} recipe
 * @returns {Signal}
 */
function finished({ peak, fadeOut = FADE_OUT, make }) {
  const x = normalize(fade(centered(make()), FADE_IN, 0), peak);
  const floor = dB(TAIL_FLOOR);
  let end = x.length - 1;
  while (end > 0 && Math.abs(x[end] ?? 0) < floor) end--;
  return fade(x.subarray(0, end + 1 + Math.round(fadeOut * SR)), 0, fadeOut);
}

/**
 * The game's sound build, its recipes in the order the sprite holds them, the
 * view's.
 *
 * @type {SoundBuild<Recipe>}
 */
export const SOUND_BUILD = {
  recipes: [...MOVE, ...SPECIALS, ...BOARD, ...LEVEL],
  finish: finished,
  wavFolder: join(import.meta.dirname, "sounds/wav"),
  spriteFolder: join(import.meta.dirname, "../src/scene/sounds"),
  encoding: SPRITE_ENCODING,
};

if (import.meta.main) {
  process.exitCode = await runSoundBuild(process.argv.slice(2), SOUND_BUILD);
}
