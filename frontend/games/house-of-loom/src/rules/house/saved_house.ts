// The house read back from storage or a bug report, every room and each
// lamp's light. Each part it can't trust, an id the catalog lacks above
// all, is dropped: a room it can't read is as it starts, a thing that
// names no room thing or another spot's leaves its spot bare, or for the
// walls and the floor, as the room starts; a dye the catalog lacks, or
// the thing's own, is left out, and a light is kept only on a lamp.

import { isRecord } from "@fz/core/json";
import { recordOf } from "@fz/core/records";
import { isDyeId } from "../catalog/dyes";
import { ROOMS, ROOM_IDS } from "../catalog/rooms";
import {
  ROOM_THINGS,
  type RoomThing,
  isRoomThingId,
} from "../catalog/room_things";
import { LOOSE_SPOTS, type SpotId } from "../catalog/spots";
import type { Decor, House, Placed } from "./decor";

/** Returns the house read back as it was kept, each room's parts it can't trust dropped, and every room it can't read at all as it starts. */
export function readHouse(value: unknown): House {
  const stored = isRecord(value) ? value : {};
  return recordOf(ROOM_IDS, (room) =>
    readDecor(stored[room], ROOMS[room].decor),
  );
}

/** Returns a room read back, each spot it can't trust bare, but its walls and its floor, which are then the room's as it starts, or the room as it starts where it isn't a room's record at all. */
function readDecor(value: unknown, start: Decor): Decor {
  if (!isRecord(value)) return start;
  return {
    walls: placedOf(value["walls"], "walls") ?? start.walls,
    floor: placedOf(value["floor"], "floor") ?? start.floor,
    ...LOOSE_SPOTS.reduce<LooseSpots>(
      (loose, spot) => ({ ...loose, ...looseIn(value, spot) }),
      {},
    ),
  };
}

/** Describes the spots of a room that may be bare, each holding a thing where it holds one. */
type LooseSpots = Partial<Readonly<Record<SpotId, Placed>>>;

/** Returns a spot that may be bare read back, as a record to spread into a room, or none where its thing can't be trusted. */
function looseIn(
  stored: Readonly<Record<string, unknown>>,
  spot: SpotId,
): LooseSpots {
  const placed = placedOf(stored[spot], spot);
  return placed === null ? {} : { [spot]: placed };
}

/** Returns a spot's thing read back, its dye left out where it is the thing's own or one the catalog lacks, lit only where it is a lamp's light kept on, or null where it names no thing of that spot. */
function placedOf(value: unknown, spot: SpotId): Placed | null {
  if (!isRecord(value)) return null;
  const { id, dye, lit } = value;
  if (!isRoomThingId(id)) return null;
  const thing: RoomThing = ROOM_THINGS[id];
  if (thing.slot !== spot) return null;
  const lamp = thing.answer?.light !== undefined;
  return {
    id,
    ...(isDyeId(dye) && dye !== thing.dye ? { dye } : {}),
    ...(lit === true && lamp ? { lit } : {}),
  };
}
