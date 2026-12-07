// Automated visit players: for a request, a beam search for the fewest
// changes from the look a fuzzball arrives in to one that grants all 3
// wishes (look_solver.ts), and a random dresser; for a guest, a random
// decorator and a hill-climbing search for the fewest things in a guest
// room that grants all 3 (room_solver.ts). Each plays with what a player
// owns on reaching the visit (owned_at.ts), judges by the game's own judge,
// and draws from deterministic xorshift numbers so every_visit.spec.ts
// holds the report tables to src/rules/visits/golden/report_tables.json.
// The report (tools/report-visits.mjs) loads it through Vite, so this is
// held as the rules are (eslint.config.js), to their fence.

import { createXorshift } from "@fz/core/random";
import type { RoomThingId } from "../rules/catalog/room_things";
import type { WardrobeId } from "../rules/catalog/wardrobe";
import { surpriseRoom } from "../rules/house/surprise";
import { judgeLook, judgeRoom } from "../rules/judge/judge";
import { visitorOf } from "../rules/judge/look_wishes";
import { ownedByKind, surpriseLook } from "../rules/look/surprise";
import { NO_KEEPS } from "../rules/visits/requests";
import type { GuestVisit, RequestVisit } from "../rules/visits/visit";
import {
  BARE_ROOM,
  type FoundRoom,
  type RoomClimbLimits,
  fewestRoomThings,
} from "./room_solver";

export {
  type FoundLook,
  type SearchLimits,
  fewestChanges,
  laidOut,
  lookNearness,
  oneChangeFrom,
} from "./look_solver";
export { type Wardrobe, roomThingsAt, tilesAt, wardrobeOf } from "./owned_at";
export {
  type FoundRoom,
  type RoomClimbLimits,
  fewestRoomThings,
  roomNearness,
} from "./room_solver";

/** Describes how often a random player earns at least 1, at least 2 and all 3 stars, each a share from 0 to 1. */
export type StarShares = readonly [number, number, number];

/** Describes how many rooms a guest's random decorator tries, and how many climbs its search makes, of so many steps each. */
export interface GuestLimits extends RoomClimbLimits {
  readonly rooms?: number;
}

/** Describes a guest played: how often its random decorator earns each star, and the room with the fewest things its search found that grants all 3 wishes, none where it found none. */
export interface GuestPlayed {
  readonly atLeast: StarShares;
  readonly fewest: FoundRoom | undefined;
}

/** How many looks the random dresser tries, and rooms the random decorator. */
export const RANDOM_TRIES = 4000;

/** Prime mixed into a visit's seed: times a request's id's length or a guest's number, plus the tries. */
const SEED_PRIME = 7919;

/**
 * Returns how many visits earn at least 1, at least 2 and all 3 stars, by
 * the stars each earned, as shares of them all.
 *
 * @throws {RangeError} For no visits, which no share can be taken of.
 */
function sharesOf(stars: readonly number[]): StarShares {
  if (stars.length === 0) {
    throw new RangeError("A random player takes a share of 1 try or more.");
  }
  const atLeast = (least: number): number =>
    stars.filter((each) => each >= least).length / stars.length;
  return [atLeast(1), atLeast(2), atLeast(3)];
}

/**
 * Returns how often a look drawn at random from what a player owns earns a
 * request at least 1, at least 2 and all 3 stars, each look drawn via
 * Surprise me from deterministic seeded xorshift numbers.
 */
export function randomDresser(
  request: RequestVisit,
  owned: readonly WardrobeId[],
  looks = RANDOM_TRIES,
): StarShares {
  const random = createXorshift(request.id.length * SEED_PRIME + looks);
  const roll = {
    owned: ownedByKind(owned),
    arrived: request.arrives,
    keeps: request.keeps ?? NO_KEEPS,
    random,
  };
  const visitor = visitorOf(request, request.arrives);
  const stars = Array.from({ length: looks }, () => {
    const { look } = surpriseLook(request.arrives, roll);
    return judgeLook(request.wishes, look, visitor).stars;
  });
  return sharesOf(stars);
}

/**
 * Returns a guest played two ways, from the room things a player owns on
 * reaching it: how often a room done at random via Surprise me earns at
 * least 1, at least 2 and all 3 stars; and the room with the fewest things
 * a search finds that grants all 3 wishes.
 *
 * Both draw from the same seeded xorshift stream in turn, the decorator's
 * rooms first, so the search result depends on the room count.
 */
export function playGuest(
  guest: GuestVisit,
  owned: ReadonlySet<RoomThingId>,
  { rooms = RANDOM_TRIES, ...limits }: GuestLimits = {},
): GuestPlayed {
  const random = createXorshift(SEED_PRIME * guest.number + rooms);
  const stars = Array.from(
    { length: rooms },
    () =>
      judgeRoom(guest.wishes, surpriseRoom(BARE_ROOM, owned, random).decor)
        .stars,
  );
  const fewest = fewestRoomThings(guest, owned, random, limits);
  return { atLeast: sharesOf(stars), fewest };
}
