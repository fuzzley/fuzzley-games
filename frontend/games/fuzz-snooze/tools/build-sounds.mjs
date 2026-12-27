#!/usr/bin/env node
/**
 * Builds Fuzz Snooze's sounds from their recipes, the same bytes every run.
 *
 *   yarn build:sounds
 *
 * The recipes are the design's, a module of them for each part of play in
 * tools/sounds/, blended by tools/sounds/voices.mjs. Two of their numbers
 * were converted for the house's synth. A hiss's gain is the design's times
 * its `narrow`, by which the design's filter made a band's middle louder, and
 * the jolt's saw and pulse take in the design's levels for those waves, 0.7
 * and 0.6. A hiss's seed is the one its noise was drawn from there: 977 more
 * for each sound before it, and 131 for each hiss before it in its own.
 *
 * `@fz/dev/sounds`' `runSoundBuild()` does the rest: it writes each sound as
 * a WAV into tools/sounds/wav/, which git ignores, packs them into one
 * sprite, in the view's order, and with ffmpeg on the path encodes it into
 * src/scene/sounds/, beside its map and its WAV's digest.
 * `tools/build-sounds.spec.ts` holds each sound to its pinned measures in
 * `tools/sounds/measures.json`, all of them to the design's checks, and the
 * shipped sprite to the recipes as they are.
 */
import { join } from "node:path";
import { runSoundBuild } from "@fz/dev/sounds";
import { RECIPES as GAME } from "./sounds/game.mjs";
import { RECIPES as HAZARDS } from "./sounds/hazards.mjs";
import { RECIPES as SPARKS } from "./sounds/sparks.mjs";
import { RECIPES as STATIC } from "./sounds/static.mjs";
import { blended } from "./sounds/voices.mjs";

/** @import { SoundBuild } from "@fz/dev/sounds" */
/** @import { Recipe } from "./sounds/voices.mjs" */

/**
 * The game's sound build, its recipes in the order the sprite holds them, the
 * view's.
 *
 * @type {SoundBuild<Recipe>}
 */
export const SOUND_BUILD = {
  recipes: [...SPARKS, ...HAZARDS, ...STATIC, ...GAME],
  finish: blended,
  wavFolder: join(import.meta.dirname, "sounds/wav"),
  spriteFolder: join(import.meta.dirname, "../src/scene/sounds"),
};

if (import.meta.main) {
  process.exitCode = await runSoundBuild(process.argv.slice(2), SOUND_BUILD);
}
