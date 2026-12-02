// Restart in a room: everything taken out but the walls and the floor,
// which keep their dyes.

import { LOOSE_SPOTS } from "../catalog/spots";
import type { Decor } from "./decor";
import type { Redecorated } from "./redecorated";

/** Returns a room started again, as Restart does: everything taken out but its walls and its floor, or null where it holds nothing else. */
export function restartRoom(decor: Decor): Redecorated | null {
  if (LOOSE_SPOTS.every((spot) => decor[spot] === undefined)) return null;
  const is: Decor = { walls: decor.walls, floor: decor.floor };
  return {
    decor: is,
    change: { kind: "decor", how: "restart", was: decor, is },
  };
}
