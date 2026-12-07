// What plays under everything: a bed for each sector and for Endless, and
// two layers the game fades in over a bed as static climbs. Each is a place,
// not a tune, in stereo, and loops with no seam, because everything in it
// turns a whole number of times in the loop: every tone, every swell, and
// every tail, which is folded back onto the loop's start.
//
// Nothing pitched is held above 620 Hz in the two beds heard longest, the
// Inner belt's and Endless's: a steady high tone tires an ear over minutes.
// What is high in them comes and goes, as air or as a struck note.

import { ENDLESS, INNER_BELT } from "./drift.mjs";
import { IRON_REACH, STORM } from "./drones.mjs";
import { PULSE, SHIMMER } from "./layers.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */

/** @type {readonly Recipe[]} */
export const SOUNDS = [INNER_BELT, IRON_REACH, STORM, ENDLESS, PULSE, SHIMMER];
