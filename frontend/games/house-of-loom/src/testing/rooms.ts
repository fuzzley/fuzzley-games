// A room's decor written short, a thing by its id, so a spec reads as the
// design's rooms do. Beside it, the room things that answer a tap.

import {
  type Answer,
  ROOM_THINGS,
  ROOM_THING_IDS,
  type RoomThing,
  type RoomThingId,
} from "../rules/catalog/room_things";
import type { SpotId } from "../rules/catalog/spots";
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

/** Describes a room thing that answers a tap: its id, the spot it goes in, and how it answers. */
export interface AnsweringThing {
  readonly id: RoomThingId;
  readonly spot: SpotId;
  readonly answer: Answer;
}

/** Every room thing that answers a tap, in the catalog's order: all but the walls and the floors. */
export const ANSWERING_THINGS: readonly AnsweringThing[] =
  ROOM_THING_IDS.flatMap((id) => {
    const { slot, answer }: RoomThing = ROOM_THINGS[id];
    return answer === undefined ? [] : [{ id, spot: slot, answer }];
  });

/** Returns how a room thing answers a tap, throwing for a thing that doesn't, as the walls and the floors don't. */
export function answerOf(id: RoomThingId): Answer {
  const answering = ANSWERING_THINGS.find((thing) => thing.id === id);
  if (answering === undefined) {
    throw new RangeError(`${id} doesn't answer a tap.`);
  }
  return answering.answer;
}
