// A game as storage keeps it, and read back: where the player is, with the
// shelf open there, the look, the house with every lamp, the visit in
// play with the look it arrived in, and Liana's welcome while it waits.
// The progress is kept apart, and a game is read back with it. The album,
// which a key of its own keeps, is left out. Undo's steps are not kept, so
// a game taken up has none, as the design's page had none after a reload.
// Each part it can't trust is dropped, as the readers of the look, the house and the visit
// drop theirs, and a place it can't read is the dressing room with the
// hats' shelf open, where a game begins.

import { isRecord } from "@fz/core/json";
import { isOneOf } from "@fz/core/records";
import { isRoomId } from "../catalog/rooms";
import { isSpotId } from "../catalog/spots";
import type { House } from "../house/decor";
import { readHouse } from "../house/saved_house";
import type { Look } from "../look/look";
import { readLook } from "../look/saved_look";
import { readInPlay } from "../visits/saved_progress";
import { gameBegun } from "./act";
import {
  type Away,
  type Game,
  type InPlay,
  PARTS,
  type Part,
  type Place,
  type Progress,
  type ShelfPlace,
} from "./game";

/** The shape a game is kept in; a reader drops any other. */
export const SAVED_GAME_VERSION = 1;

/** Describes a game as storage keeps it: where the player is, the look, the house, the visit in play, where one is, and Liana's welcome, where it waits on the player. */
export interface SavedGame {
  readonly place: Place;
  readonly look: Look;
  readonly house: House;
  readonly visit?: InPlay;
  /** False while Liana's welcome waits on the player, and left out once it is answered, as every game kept before the welcome came was. */
  readonly welcomed?: false;
}

/** Returns what storage keeps of a game. */
export function savedGameOf({
  place,
  look,
  house,
  visit,
  welcomed,
}: Game): SavedGame {
  return {
    place,
    look,
    house,
    ...(visit === undefined ? {} : { visit }),
    ...(welcomed ? {} : { welcomed: false }),
  };
}

/**
 * Returns a game taken up from what storage kept of it, with the progress
 * read back apart, an empty album and no steps for Undo, and Liana's
 * welcome answered unless it is kept waiting; each part it can't trust is
 * dropped: the look's, the house's and the visit's as their readers drop
 * them, and a place it can't read the dressing room with the hats' shelf
 * open.
 */
export function readSavedGame(
  saved: Readonly<Record<string, unknown>>,
  progress: Progress,
): Game {
  const begun = gameBegun(readHouse(saved["house"]));
  return {
    ...begun,
    place: readPlace(saved["place"]) ?? begun.place,
    look: readLook(saved["look"]) ?? begun.look,
    visit: readInPlay(saved["visit"], progress.stars),
    progress,
    welcomed: saved["welcomed"] !== false,
  };
}

/** Returns a place read back, or null where it names none: the house card with the place it was opened over, where that can be read back, or a place away from the card. */
function readPlace(value: unknown): Place | null {
  if (!isRecord(value) || value["kind"] !== "houseCard") return readAway(value);
  const over = readAway(value["over"]);
  return over === null ? { kind: "houseCard" } : { kind: "houseCard", over };
}

/** Returns a place away from the house card read back, or null where it names none: the front door with the place it was come to over, where that can be read back, or a place to dress or decorate in. */
function readAway(value: unknown): Away | null {
  if (!isRecord(value) || value["kind"] !== "frontDoor") {
    return readShelfPlace(value);
  }
  const over = readShelfPlace(value["over"]);
  return over === null ? { kind: "frontDoor" } : { kind: "frontDoor", over };
}

/** Returns the dressing room or a room read back, with the shelf open there, or null where it names neither. */
function readShelfPlace(value: unknown): ShelfPlace | null {
  if (!isRecord(value)) return null;
  const { kind, part, room } = value;
  switch (kind) {
    case "dressingRoom":
      return isPart(part) ? { kind, part } : null;
    case "room":
      return isRoomId(room) && isSpotId(part) ? { kind, room, part } : null;
    default:
      return null;
  }
}

/** Returns whether a value names a part of the dressing room's shelves. */
function isPart(value: unknown): value is Part {
  return isOneOf(value, PARTS);
}
