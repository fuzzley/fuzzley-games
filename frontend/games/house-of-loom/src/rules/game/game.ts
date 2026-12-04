// The whole state of a game: where the player is, the look, the house, the
// visit in play with what the player left at home for it, Undo's steps,
// the progress, the album and whether Liana's welcome is answered. A game
// is kept as it changes, and nothing but the rules' own functions makes a
// new one.

import type { UndoSteps } from "@fz/core/undo";
import type { Stars } from "@fz/dress-up/rules/wishes";
import type { RoomId } from "../catalog/rooms";
import { SLOT_IDS, type SlotId } from "../catalog/slots";
import type { SpotId } from "../catalog/spots";
import type { Decor, House } from "../house/decor";
import type { Look } from "../look/look";
import { type Gift, type VisitKey, kindOfKey } from "../visits/visit";

/** The fur's parts, each a tab of the fur's shelf: its cut, its dye, its pattern and its charge. */
export const FUR_PARTS = [
  "cut",
  "dye",
  "pattern",
  "charge",
] as const satisfies readonly string[];

/** A part of the fur, such as "pattern". */
export type FurPart = (typeof FUR_PARTS)[number];

/** A part of the dressing room's shelves: one of the fur's, or any other slot. */
export type Part = FurPart | Exclude<SlotId, "fur">;

/** Every part of the dressing room's shelves: the fur's, then every other slot, in the order the shelves take them. */
export const PARTS: readonly Part[] = [
  ...FUR_PARTS,
  ...SLOT_IDS.filter((slot) => slot !== "fur"),
];

/**
 * Describes a place the player dresses the fuzzball or decorates a room
 * in, the dressing room or a room, with the part whose shelf is open.
 *
 * The page a shelf shows is the shell's, not the game's.
 */
export type ShelfPlace =
  | { readonly kind: "dressingRoom"; readonly part: Part }
  | { readonly kind: "room"; readonly room: RoomId; readonly part: SpotId };

/**
 * Describes where the player is away from the house card: the dressing
 * room or a room, or the front door, with the place it was come to over,
 * which its Close goes back to, the dressing room with the hats' shelf
 * open where it names none.
 */
export type Away =
  ShelfPlace | { readonly kind: "frontDoor"; readonly over?: ShelfPlace };

/**
 * Describes where the player is: away from the house card, or at it, over
 * the place it was opened in, which its Close goes back to.
 */
export type Place = { readonly kind: "houseCard"; readonly over?: Away } | Away;

/** Describes what the player left at home for a visit: the look in the dressing room, and the house, each room as they decorated it. */
export interface Home {
  readonly look: Look;
  readonly house: House;
}

/** Describes a visit in play: the visit, by its key, the look it arrived in, and what the player left at home for it. */
export interface InPlay {
  readonly visit: VisitKey;
  /**
   * The look it arrived in, which a wish for something new is judged
   * against: kept with the game, so a game taken up after the visit's file
   * has changed judges against the look the player saw arrive.
   */
  readonly arrived: Look;
  /**
   * The look and the house the player left as the first of the visits in
   * a row began: each visit begins in that house, in the look it arrives
   * in, and the last gives both back as it ends. Left out of a visit kept
   * before the game kept them, which ends leaving the look and the house
   * as they are.
   */
  readonly home?: Home;
}

/** Returns the request in play, which keeps the look it is judged on, or none where no request is. */
export function requestInPlay({ visit }: Game): InPlay | undefined {
  return visit !== undefined && kindOfKey(visit.visit) === "request"
    ? visit
    : undefined;
}

/** How many changes Undo goes back through, the look's and each room's. */
export const UNDO_DEPTH = 40;

/** Describes the steps Undo goes back through: the look's, and each room's. */
export interface Undo {
  readonly look: UndoSteps<Look>;
  readonly rooms: Readonly<Record<RoomId, UndoSteps<Decor>>>;
}

/** Describes how far the player has come: the most stars each visit has given, and the gift woven since the house card last opened. */
export interface Progress {
  /** The most stars each visit has given, by its key, where it has been played. */
  readonly stars: Readonly<Record<VisitKey, Stars>>;
  /** The gift woven since the house card was last shown, which Liana tells of there, cleared as the player leaves the card. */
  readonly woven: Gift | undefined;
}

/** Describes a game: everything the player has done that a later tap reads. */
export interface Game {
  readonly place: Place;
  /** The look in the dressing room, the fuzzball standing in a room. */
  readonly look: Look;
  readonly house: House;
  readonly visit: InPlay | undefined;
  readonly undo: Undo;
  readonly progress: Progress;
  /** The looks kept in the album, oldest first. */
  readonly album: readonly Look[];
  /** Whether Liana's welcome is answered: not as a page loads, or a game begins anew, until the player answers it. */
  readonly welcomed: boolean;
}
