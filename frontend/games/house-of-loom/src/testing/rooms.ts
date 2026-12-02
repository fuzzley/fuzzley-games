// A room's decor written short, a thing by its id, so a spec reads as the
// design's rooms do.

import type { RoomThingId } from "../rules/catalog/room_things";
import type { Decor, Placed } from "../rules/house/decor";

/** Describes a thing in a spot written short: its id, or the thing whole where it is dyed or lit. */
export type ShortPlaced = RoomThingId | Placed;

/** Describes a room's decor written short: its walls and floor, and a thing in each spot it fills, each by its id where it isn't dyed or lit. */
export type ShortDecor = { readonly [S in keyof Decor]: ShortPlaced };

/** Returns a thing in a spot written short in full. */
function placedOf(thing: ShortPlaced): Placed {
  return typeof thing === "string" ? { id: thing } : thing;
}

/** Returns a room's decor written short in full, a spot it leaves empty left out. */
export function decorOf(short: ShortDecor): Decor {
  const { walls, floor, window, hanging, above, rug, big, corner } = short;
  return {
    walls: placedOf(walls),
    floor: placedOf(floor),
    ...(window === undefined ? {} : { window: placedOf(window) }),
    ...(hanging === undefined ? {} : { hanging: placedOf(hanging) }),
    ...(above === undefined ? {} : { above: placedOf(above) }),
    ...(rug === undefined ? {} : { rug: placedOf(rug) }),
    ...(big === undefined ? {} : { big: placedOf(big) }),
    ...(corner === undefined ? {} : { corner: placedOf(corner) }),
  };
}
