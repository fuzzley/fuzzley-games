// The pod's own sounds: its four weapons and the tail a burst ends with,
// its engine, its dash, the static it gathers and the zap that spends it,
// its glass shield, and what a hit does to it. The shots are the quietest
// sounds of the game and dry, as they are heard seven or fourteen times a
// second; the zap and the pod's loss are the loudest things the player does
// and has done to them.

import { DAMAGE_SOUNDS } from "./damage.mjs";
import { FLIGHT_SOUNDS } from "./flight.mjs";
import { STATIC_SOUNDS } from "./static.mjs";
import { WEAPON_SOUNDS } from "./weapons.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */

/** @type {readonly Recipe[]} */
export const SOUNDS = [
  ...WEAPON_SOUNDS,
  ...FLIGHT_SOUNDS,
  ...STATIC_SOUNDS,
  ...DAMAGE_SOUNDS,
];
