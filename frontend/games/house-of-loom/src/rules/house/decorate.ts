// What a room's shelves and its things do to its spots: a thing put in its
// spot in place of what the spot held, or taken out where the spot holds
// it, a spot emptied by Nothing, a swatch's dye on the open spot's thing,
// and a thing tapped in the room answering, a lamp's light turned on or off
// and kept so. Each but a thing's answer is @fz/dress-up's rule over the
// house's catalog, under spot rules that never leave the walls or the
// floor bare.

import {
  type SlotChanged,
  clearSlot,
  dyeSlot,
  tapThing,
} from "@fz/dress-up/rules/slots";
import type { DyeId } from "../catalog/dyes";
import {
  ROOM_THINGS,
  type RoomThing,
  type RoomThingId,
} from "../catalog/room_things";
import { SPOT_RULES, type SpotId } from "../catalog/spots";
import type { Decor, Placed } from "./decor";
import type { Answering, Redecorated } from "./redecorated";

/**
 * Returns a room with a thing's tile tapped: put in its spot in place of
 * what the spot held, in its own dye, or taken out where the spot holds it,
 * whatever its dye and light, or null where that would leave the walls or
 * the floor bare.
 */
export function placeThing(decor: Decor, id: RoomThingId): Redecorated | null {
  const spot = ROOM_THINGS[id].slot;
  return placeChange(spot, tapThing(decor, spot, { id }, SPOT_RULES));
}

/** Returns a room with a spot's thing taken out, as its shelf's Nothing does, or null where the spot holds nothing or is the walls or the floor. */
export function clearSpot(decor: Decor, spot: SpotId): Redecorated | null {
  return placeChange(spot, clearSlot(decor, spot, SPOT_RULES));
}

/** Returns a room with a swatch's dye on a spot's thing, its light left as it was, or null where the spot holds nothing or its thing shows that dye already. */
export function tintSpot(
  decor: Decor,
  spot: SpotId,
  dye: DyeId,
): Redecorated | null {
  const dyed = dyeSlot(decor, spot, dye, ROOM_THINGS);
  if (dyed === null) return null;
  return {
    decor: dyed.dressable,
    change: { kind: "tint", spot, was: dyed.was, is: dyed.is },
  };
}

/** Returns whether a spot's thing answers a tap, as 49 of the 60 room things do, the walls and the floors none of them. */
export function answersTap(decor: Decor, spot: SpotId): boolean {
  const placed = decor[spot];
  if (placed === undefined) return false;
  const thing: RoomThing = ROOM_THINGS[placed.id];
  return thing.answer !== undefined;
}

/**
 * Returns a room with the thing in a spot tapped: it answers, and where it
 * has a light, the light is turned on or off and kept so; or null where the
 * spot holds nothing or its thing doesn't answer.
 *
 * A thing with no light answers in a room left as it was, the same decor.
 */
export function answerTap(decor: Decor, spot: SpotId): Answering | null {
  const placed = decor[spot];
  if (placed === undefined) return null;
  const thing: RoomThing = ROOM_THINGS[placed.id];
  const { answer } = thing;
  if (answer === undefined) return null;
  const answered = { kind: "answer", spot, thing: placed.id, answer } as const;
  if (answer.light === undefined) {
    return { decor, change: { ...answered, lit: undefined } };
  }
  const on = placed.lit === undefined;
  return {
    decor: { ...decor, [spot]: on ? { ...placed, lit: true } : unlit(placed) },
    change: { ...answered, lit: on },
  };
}

/** Returns a thing with its light off, the rest of it as it was. */
function unlit(placed: Placed): Placed {
  const { lit: _lit, ...off } = placed;
  return off;
}

/** Returns a spot's thing put in, swapped or taken out as a room's change, or null where the spot was left as it was. */
function placeChange(
  spot: SpotId,
  changed: SlotChanged<Decor, Placed | undefined> | null,
): Redecorated | null {
  if (changed === null) return null;
  const { dressable, was, is } = changed;
  return { decor: dressable, change: { kind: "place", spot, was, is } };
}
