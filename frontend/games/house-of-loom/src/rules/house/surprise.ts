// Surprise me in a room: every spot rolled from the room things a player
// owns, by a random the game hands in, as @fz/dress-up's `rollSlots()`
// rolls them: the walls and the floor always, each other spot by a share,
// each thing in its own dye or, by a share, one drawn from the 12.

import { rollSlots } from "@fz/dress-up/rules/surprise";
import { DYE_IDS } from "../catalog/dyes";
import {
  ROOM_THINGS,
  ROOM_THING_IDS,
  type RoomThingId,
} from "../catalog/room_things";
import { SPOT_IDS, SPOT_RULES } from "../catalog/spots";
import type { Decor } from "./decor";
import type { Redecorated } from "./redecorated";

/** The share of the spots that may be bare a roll fills. */
export const SPOTS_FILLED = 0.6;

/** The share of the things a roll puts in that it gives a dye drawn from the 12, the rest keeping their own. */
export const THINGS_DYED = 0.35;

/**
 * Returns a room made over by Surprise me: each spot, back to front, rolled
 * from the room things owned, which a roll draws from in the catalog's
 * order, every lamp dark.
 */
export function surpriseRoom(
  decor: Decor,
  owned: ReadonlySet<RoomThingId>,
  random: () => number,
): Redecorated {
  const is = rollSlots(
    decor,
    { slots: SPOT_IDS, rules: SPOT_RULES, filled: SPOTS_FILLED },
    {
      owned: ROOM_THING_IDS.filter((id) => owned.has(id)),
      catalog: ROOM_THINGS,
      dyes: DYE_IDS,
      dyed: THINGS_DYED,
    },
    random,
  );
  return {
    decor: is,
    change: { kind: "decor", how: "surprise", was: decor, is },
  };
}
