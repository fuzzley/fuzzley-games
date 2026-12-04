// A game as storage keeps it, and read back: what a fresh load of the page
// takes up, where the player was, with the shelf open there, the look and
// the house with every lamp, each as the player left it at home, a visit in
// play left out; and a game as a bug report carries it, the visit in play
// kept, with the look it arrived in and what the player left at home for
// it. The progress is kept apart, and a game is read back with it. The
// album, which a key of its own keeps, is left out. Undo's steps are not
// kept, so a game taken up has none, as the design's page had none after a
// reload. Each part it can't trust is dropped, as the readers of the look,
// the house and the visit drop theirs, and a place it can't read is the
// dressing room with the hats' shelf open, where a game begins.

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
import { visitLeft } from "./act_visits";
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
import { placeShown } from "./places";

/** The shape a game is kept in; a reader drops any other. */
export const SAVED_GAME_VERSION = 1;

/** Describes a game as storage keeps it, or a bug report carries it: where the player is, the look, the house, and, in a report, the visit in play, where one is. */
export interface SavedGame {
  readonly place: Place;
  readonly look: Look;
  readonly house: House;
  readonly visit?: InPlay;
}

/** Returns what storage keeps of a game: the game as a fresh load of the page takes it up, any visit in play left. */
export function savedGameOf(game: Game): SavedGame {
  const { place, look, house } = takenUpAfresh(game);
  return { place, look, house };
}

/** Returns what a bug report carries of a game: where the player is, the look, the house and the visit in play, where one is, as the game stands. */
export function playedGameOf({ place, look, house, visit }: Game): SavedGame {
  return { place, look, house, ...(visit === undefined ? {} : { visit }) };
}

/**
 * Returns a game as a fresh load of the page takes it up: any visit in
 * play left, giving back the look and the house the player left at home,
 * the player at the place the page showed, off the house card and the front
 * door, and Liana's welcome waiting, as it waits as every page loads.
 */
export function takenUpAfresh(game: Game): Game {
  return {
    ...visitLeft(game),
    place: placeShown(game.place),
    welcomed: false,
  };
}

/**
 * Returns a game read back from what storage kept of it, or a bug report
 * carried, with the progress read back apart, an empty album, no steps for
 * Undo, and Liana's welcome answered; each part it can't trust is dropped:
 * the look's, the house's and the visit's as their readers drop them, and
 * a place it can't read the dressing room with the hats' shelf open.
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
    welcomed: true,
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
