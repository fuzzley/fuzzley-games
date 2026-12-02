// The fuzzball's reactions: a small hop landed.

import { pitch } from "@fz/dev/synth";
import { pat } from "./voices.mjs";

/** @import { Recipe } from "../build-sounds.mjs" */

/**
 * The reactions' recipes, in the sprite's order.
 *
 * @type {readonly Recipe[]}
 */
export const RECIPES = [
  // One soft pat, settling on E4.
  { name: "hop", seconds: 0.06, rms: -20, make: () => pat(pitch("E4"), 49) },
];
