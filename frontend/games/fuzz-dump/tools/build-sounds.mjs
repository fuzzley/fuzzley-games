#!/usr/bin/env node
/**
 * Builds Fuzz Dump's sounds from their recipes, the same bytes every run.
 *
 *   yarn build:sounds
 *
 * The recipes are the design's, ported onto `@fz/dev/synth`: a module of
 * them for each part of play in tools/sounds/, with the shapes of the
 * design's instrument the house's synth lacks, and the voices the recipes
 * share, in tools/sounds/voices.mjs. Each sound is finished as the design
 * finished its own: its start faded in over a millisecond, its end faded
 * out over its recipe's fade, and brought to the design's peak.
 *
 * `@fz/dev/sounds`' `runSoundBuild()` does the rest: it writes each sound as
 * a WAV into tools/sounds/wav/, which git ignores, packs them into one
 * sprite, in the view's order, and with ffmpeg on the path encodes it into
 * src/scene/sounds/, beside its map and its WAV's digest.
 * `tools/build-sounds.spec.ts` holds each sound to its pinned measures in
 * `tools/sounds/measures.json` and to the design's bounds, and the shipped
 * sprite to the recipes as they are.
 */
import { join } from "node:path";
import { runSoundBuild } from "@fz/dev/sounds";
import { normalize } from "@fz/dev/synth";
import { RECIPES as CARDS } from "./sounds/cards.mjs";
import { RECIPES as CLUMP } from "./sounds/clump.mjs";
import { RECIPES as PILE } from "./sounds/pile.mjs";
import { RECIPES as ROWS } from "./sounds/rows.mjs";
import { smoothFade } from "./sounds/voices.mjs";

/** @import { SoundBuild } from "@fz/dev/sounds" */
/** @import { Signal } from "@fz/dev/synth" */

/**
 * A sound, as its part of play's module describes it.
 *
 * @typedef {object} Recipe
 * @property {string} name Its name in the sprite, one of the view's `SOUNDS`.
 * @property {number} peak Its loudest sample, in dB below full scale, the design's.
 * @property {number} [fadeOut] How long its end fades out, in seconds, 3 ms unless given, longer for a room's tail.
 * @property {() => Signal} make Returns its samples, at any level.
 */

/**
 * Says what the build renders, where, and where it prints, each the build's
 * own unless a spec hands it another.
 *
 * @typedef {Partial<Omit<SoundBuild<Recipe>, "finish" | "encoding">>} BuildIo
 */

/**
 * Every recipe, in the order the sprite holds them, the view's.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [...CLUMP, ...ROWS, ...PILE, ...CARDS];

/** Where the WAVs are written, which git ignores. */
const WAV_FOLDER = join(import.meta.dirname, "sounds/wav");

/** Where the game's sprite, its map and its WAV's digest ship. */
export const SPRITE_FOLDER = join(import.meta.dirname, "../src/scene/sounds");

/** How long a sound's start fades in, in seconds, so it never clicks. */
const FADE_IN = 0.001;

/** How long a sound's end fades out, in seconds, unless its recipe says. */
const FADE_OUT = 0.003;

/**
 * Returns a recipe's sound, finished: its start faded in, its end faded
 * out, so it starts and ends at zero, and brought to its peak.
 *
 * @param {Recipe} recipe
 * @returns {Signal}
 */
export function finished({ peak, fadeOut = FADE_OUT, make }) {
  return normalize(smoothFade(make(), FADE_IN, fadeOut), peak);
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
export function run(args, io = {}) {
  return runSoundBuild(args, {
    recipes: RECIPES,
    wavFolder: WAV_FOLDER,
    spriteFolder: SPRITE_FOLDER,
    ...io,
    finish: finished,
  });
}

if (import.meta.main) process.exitCode = await run(process.argv.slice(2));
