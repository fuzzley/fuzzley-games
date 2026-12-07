// The rocks: what each material sounds like as it breaks, at each size it
// comes in, as it holds a hit, and as a volatile one goes off. Material is
// the ring: stone knocks and crumbles, ice is glass, a crystal chimes in
// key, iron clanks and rings on, a lodestone is stone over a dark tone that
// bends down, and a volatile rock thumps, roars and crackles. Size moves
// all of it down in pitch and out in time.

import { BOULDER_SOUNDS } from "./boulder.mjs";
import { CRYSTAL_SOUNDS } from "./crystal.mjs";
import { ICE_SOUNDS } from "./ice.mjs";
import { HIT_IRON, IRON_BREAK_SOUNDS } from "./iron.mjs";
import { LODESTONE_SOUNDS } from "./lodestone.mjs";
import { BREAK_CLUSTER, HIT_STONE, STONE_BREAK_SOUNDS } from "./stone.mjs";
import { VOLATILE_SOUNDS } from "./volatile.mjs";

/** @import { Recipe } from "../../build-sounds.mjs" */

/** @type {readonly Recipe[]} */
export const SOUNDS = [
  ...STONE_BREAK_SOUNDS,
  ...ICE_SOUNDS,
  ...CRYSTAL_SOUNDS,
  ...IRON_BREAK_SOUNDS,
  ...LODESTONE_SOUNDS,
  HIT_STONE,
  HIT_IRON,
  ...BOULDER_SOUNDS,
  ...VOLATILE_SOUNDS,
  BREAK_CLUSTER,
];
