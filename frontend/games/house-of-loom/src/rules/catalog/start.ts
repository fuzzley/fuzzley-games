// What a game starts with: 53 of the wardrobe's 89 tiles and 54 of the 60
// room things, the rest given by visits. start.json beside it is the
// design's requests/start.json, copied as it is and formatted, so what a
// game starts with is changed in the design's requests/ code, its JSON
// written again and copied here, never edited here alone.

import { isRecord, listOf, unknownKey } from "@fz/core/json";
import { type RoomThingId, isRoomThingId } from "./room_things";
import start from "./start.json";
import { type WardrobeId, isWardrobeId } from "./wardrobe";

/** Describes what a game starts with, as start.json writes it: the wardrobe's tiles and the room things. */
export interface Start {
  readonly things: readonly WardrobeId[];
  readonly roomThings: readonly RoomThingId[];
}

/** The keys start.json may have, so one a typo misspells isn't left unread. */
const START_KEYS = {
  things: true,
  roomThings: true,
} as const satisfies Readonly<Record<keyof Start, true>>;

/**
 * Returns what a game starts with, read from a file in start.json's shape.
 *
 * @throws {Error} Where the file isn't a record, has a key `Start` lacks,
 *   has no list of tiles or of room things, or names one the catalogs lack
 *   or one twice.
 */
export function startOf(file: unknown): Start {
  const fail = (problem: string): never => {
    throw new Error(`What a game starts with: ${problem}.`);
  };
  if (!isRecord(file)) return fail("it isn't a record");
  const extra = unknownKey(file, START_KEYS);
  if (extra !== null) fail(`it has a "${extra}", which it reads none of`);
  const things =
    listOf(file["things"], (id) => (isWardrobeId(id) ? id : null)) ??
    fail("its things aren't a list of the wardrobe's tiles");
  const roomThings =
    listOf(file["roomThings"], (id) => (isRoomThingId(id) ? id : null)) ??
    fail("its room things aren't a list of the house's");
  if (new Set(things).size < things.length) fail("it names a tile twice");
  if (new Set(roomThings).size < roomThings.length) {
    fail("it names a room thing twice");
  }
  return { things, roomThings };
}

/** What every game starts with. */
export const START: Start = startOf(start);
