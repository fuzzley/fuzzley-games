// What a player has to dress and decorate with: what a game starts with,
// and the gift of each visit that has given a star, in the order they were
// owned in, as Surprise me in the dressing room draws from them. It is
// worked out from the progress, never kept.

import type { RoomThingId } from "../catalog/room_things";
import { START } from "../catalog/start";
import type { WardrobeId } from "../catalog/wardrobe";
import type { Progress } from "../game/game";
import type { Stars } from "../judge/judged";
import { GUESTS } from "./guests";
import { REQUESTS } from "./requests";
import type { RequestVisit } from "./visit";
import { starsOf } from "./visits";

/** Describes a visit as `ownedOf()` reads it: the gift it leaves the first time it gives a star, and the most stars it has given. */
export interface GiftOf<I> {
  readonly gift: I;
  readonly stars: Stars;
}

/**
 * Returns what a player has: what the game starts with, then the gift of each
 * visit that has given a star, in the visits' order, each thing once, in
 * the first place it comes.
 *
 * Surprise me picks a thing by its place in the order it is handed, so the
 * game hands it this order, or another, such as its catalog's, kept to
 * what this `has()`.
 */
export function ownedOf<I>(
  start: Iterable<I>,
  visits: Iterable<GiftOf<I>>,
): ReadonlySet<I> {
  const owned = new Set(start);
  for (const { gift, stars } of visits) {
    if (stars > 0) owned.add(gift);
  }
  return owned;
}

/** Returns the wardrobe's tile a request's gift is, as start.json names one: a thing by its id, a cut, a pattern or a backdrop by its kind and id. */
export function tileOf(gift: RequestVisit["gift"]): WardrobeId {
  switch (gift.kind) {
    case "item":
      return gift.id;
    case "cut":
      return `cut:${gift.id}`;
    case "pattern":
      return `pattern:${gift.id}`;
    case "backdrop":
      return `backdrop:${gift.id}`;
  }
}

/** Returns the wardrobe's tiles a player owns: what a game starts with, then the gift of each request that has given a star, in the requests' order. */
export function ownedTiles(stars: Progress["stars"]): ReadonlySet<WardrobeId> {
  return ownedOf(
    START.things,
    REQUESTS.map(({ data }) => ({
      gift: tileOf(data.gift),
      stars: starsOf(stars, data),
    })),
  );
}

/** Returns the room things a player owns: what a game starts with, then the gift of each guest that has given a star, in the guests' order. */
export function ownedRoomThings(
  stars: Progress["stars"],
): ReadonlySet<RoomThingId> {
  return ownedOf(
    START.roomThings,
    GUESTS.map(({ data }) => ({
      gift: data.gift.id,
      stars: starsOf(stars, data),
    })),
  );
}
