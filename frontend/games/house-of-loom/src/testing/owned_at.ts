// What a player owns on reaching each visit, and how the solver lays out
// the wardrobe tiles owned by kind and slot. Tools load this through Vite
// via report_api.ts, so it is held as the rules are (eslint.config.js), to
// their fence.

import type { BackdropId } from "../rules/catalog/backdrops";
import type { CutId } from "../rules/catalog/cuts";
import type { PatternId } from "../rules/catalog/patterns";
import type { RoomThingId } from "../rules/catalog/room_things";
import type { ThingSlot } from "../rules/catalog/slots";
import {
  type ThingId,
  WARDROBE,
  type WardrobeId,
} from "../rules/catalog/wardrobe";
import type { Progress } from "../rules/game/game";
import { ownedByKind } from "../rules/look/surprise";
import { ownedRoomThings, ownedTiles } from "../rules/visits/gifts";
import { GUESTS } from "../rules/visits/guests";
import { REQUESTS } from "../rules/visits/requests";
import { type Visit, keyOf } from "../rules/visits/visit";

/** Describes what a player has to dress a fuzzball with, as the solver lays it out: the cuts, patterns and backdrops owned, and the things of each slot, each in the order owned. */
export interface Wardrobe {
  readonly cuts: readonly CutId[];
  readonly patterns: readonly PatternId[];
  readonly backdrops: readonly BackdropId[];
  readonly things: Readonly<Record<ThingSlot, readonly ThingId[]>>;
}

/** Returns the wardrobe's tiles a player owns on reaching a request, by its number, every request before it having given a star. */
export function tilesAt(number: number): readonly WardrobeId[] {
  return [...ownedTiles(starsBefore(REQUESTS, number))];
}

/** Returns the room things a player owns on reaching a guest, by its number, every guest before it having given a star. */
export function roomThingsAt(number: number): ReadonlySet<RoomThingId> {
  return ownedRoomThings(starsBefore(GUESTS, number));
}

/** Returns a star from each visit of a list before a number. */
function starsBefore(
  visits: readonly { readonly number: number; readonly data: Visit }[],
  number: number,
): Progress["stars"] {
  return Object.fromEntries(
    visits
      .filter((entry) => entry.number < number)
      .map(({ data }) => [keyOf(data), 1]),
  );
}

/** Returns the wardrobe the solver dresses from, laid out from the tiles owned, each kind in the order owned. */
export function wardrobeOf(owned: Iterable<WardrobeId>): Wardrobe {
  const { things, cuts, patterns, backdrops } = ownedByKind(owned);
  const inSlot = (slot: ThingSlot): readonly ThingId[] =>
    things.filter((id) => WARDROBE[id].slot === slot);
  return {
    cuts,
    patterns,
    backdrops,
    things: {
      hat: inSlot("hat"),
      glasses: inSlot("glasses"),
      neck: inSlot("neck"),
      face: inSlot("face"),
      seat: inSlot("seat"),
      clingers: inSlot("clingers"),
    },
  };
}
