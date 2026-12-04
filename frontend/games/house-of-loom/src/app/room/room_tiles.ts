// The tiles of a room's spot's shelf, as the design's shelfOf() lists
// them: the spot's things in the catalog's order, led by Nothing where the
// spot may be bare, as all but the walls and the floor may. A tile is in
// where the room has it in its spot, and locked where the player doesn't
// own it yet. And the tap each tile plays.

import {
  ROOM_THINGS,
  ROOM_THING_IDS,
  type RoomThingId,
  isRoomThingId,
} from "../../rules/catalog/room_things";
import { SPOT_RULES, type SpotId } from "../../rules/catalog/spots";
import type { Tap } from "../../rules/game/act";
import type { Decor } from "../../rules/house/decor";
import type { ShelfTile } from "../shelves/shelf.component";
import { marksOf } from "../shelves/shelf_tiles";

/** Describes what a room's shelf's tiles are worked out from: the room as it is decorated, the room things the player owns, and whether a tile shows its styles' marks, as it does while a guest stays. */
export interface RoomShelfOf {
  readonly decor: Decor;
  readonly owned: ReadonlySet<RoomThingId>;
  readonly marked: boolean;
}

/** Returns the tiles of a spot's shelf, in the order they stand. */
export function roomTilesOf(
  spot: SpotId,
  { decor, owned, marked }: RoomShelfOf,
): readonly ShelfTile<RoomThingId>[] {
  const placed = decor[spot];
  const things = ROOM_THING_IDS.filter(
    (id) => ROOM_THINGS[id].slot === spot,
  ).map((id): ShelfTile<RoomThingId> => ({
    kind: "thing",
    id,
    name: ROOM_THINGS[id].name,
    worn: placed?.id === id,
    locked: !owned.has(id),
    marks: marksOf(ROOM_THINGS[id].styles, marked),
  }));
  return SPOT_RULES[spot].must
    ? things
    : [{ kind: "nothing", worn: placed === undefined }, ...things];
}

/** Returns the tap a room's tile plays: a thing's, which puts it in its spot or takes it out, or Nothing's, or null for an id a room's shelf doesn't show. */
export function roomTileTap(id: string | null): Tap | null {
  if (id === null) return { kind: "nothing" };
  return isRoomThingId(id) ? { kind: "roomThing", id } : null;
}
