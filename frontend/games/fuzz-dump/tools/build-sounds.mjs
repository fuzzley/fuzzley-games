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
function finished({ peak, fadeOut = FADE_OUT, make }) {
  return normalize(smoothFade(make(), FADE_IN, fadeOut), peak);
}

/**
 * The game's sound build, its recipes in the order the sprite holds them, the
 * view's.
 *
 * @type {SoundBuild<Recipe>}
 */
export const SOUND_BUILD = {
  recipes: [...CLUMP, ...ROWS, ...PILE, ...CARDS],
  finish: finished,
  wavFolder: join(import.meta.dirname, "sounds/wav"),
  spriteFolder: join(import.meta.dirname, "../src/scene/sounds"),
};

if (import.meta.main) {
  process.exitCode = await runSoundBuild(process.argv.slice(2), SOUND_BUILD);
}
