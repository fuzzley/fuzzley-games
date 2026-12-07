// Guest room hill-climbing search: per-wish nearness scoring and the search
// for the fewest loose things in a guest room that grants all 3 wishes.
// Tools load this through Vite via solver.ts, so it is held as the rules
// are (eslint.config.js), to their fence.

import { drawFrom } from "@fz/core/random";
import type { RoomThingId } from "../rules/catalog/room_things";
import {
  LOOSE_SPOTS,
  SPOT_IDS,
  SPOT_RULES,
  type SpotId,
} from "../rules/catalog/spots";
import type { Decor, Placed } from "../rules/house/decor";
import { surpriseRoom } from "../rules/house/surprise";
import { judgeRoom } from "../rules/judge/judge";
import { MOST_STARS, type Wishes } from "../rules/judge/judged";
import {
  dyedSpots,
  looseFilled,
  roomGrants,
  styledCount as styledInRoom,
} from "../rules/judge/room_wishes";
import type { RoomWish, VisitWish } from "../rules/judge/wishes";
import { clearSlot } from "../rules/slots/slots";
import type { GuestVisit } from "../rules/visits/visit";

/** Describes how many climbs a guest's search makes, of so many steps each. */
export interface RoomClimbLimits {
  readonly climbs?: number;
  readonly steps?: number;
}

/** Describes a guest room a search found that grants all 3 wishes: how many things it holds besides its walls and floor, and the room. */
export interface FoundRoom {
  readonly things: number;
  readonly decor: Decor;
}

/** How many climbs a guest's search makes from a bare room. */
const CLIMBS = 60;

/** How many steps each climb of a guest's search takes. */
const CLIMB_STEPS = 400;

/** The things a guest's search starts each climb from: painted walls and a floor of boards. */
export const BARE_ROOM: Decor = {
  walls: { id: "paint" },
  floor: { id: "boards" },
};

/**
 * Returns how near a room is to granting a guest's wish, from 0 to 1:
 * 1 where it grants it, and otherwise the share it has of what a wish that
 * counts asks, or 0 for one that doesn't count.
 */
export function roomNearness(
  { wish }: VisitWish<RoomWish>,
  decor: Decor,
): number {
  if (roomGrants(wish, decor)) return 1;
  switch (wish.ask) {
    case "style":
      return styledInRoom(decor, wish.style) / wish.count;
    case "dye":
      return dyedSpots(decor, wish.dye) / wish.count;
    case "full":
      return looseFilled(decor) / LOOSE_SPOTS.length;
    case "spot":
    case "bare":
    case "thing":
    case "noStyle":
    case "sameDye":
      return 0;
  }
}

/** Returns how near a room is to granting all of a guest's wishes, each wish's nearness added up in their order, less a hundredth for each thing besides its walls and floor. */
function roomScore(wishes: Wishes<VisitWish<RoomWish>>, decor: Decor): number {
  return (
    wishes.reduce((sum, wish) => sum + roomNearness(wish, decor), 0) -
    looseFilled(decor) / 100
  );
}

/**
 * Returns a room with a spot given a thing, or taken out of it, or the room
 * as it is where the spot is bare already, or must hold something.
 */
function withSpot(
  decor: Decor,
  spot: SpotId,
  placed: Placed | undefined,
): Decor {
  if (placed !== undefined) return { ...decor, [spot]: placed };
  return clearSlot(decor, spot, SPOT_RULES)?.dressable ?? decor;
}

/**
 * Returns the guest room with the fewest loose things a hill-climbing search
 * finds that grants all 3 of a guest's wishes, or undefined where it finds
 * none. Each climb starts from {@link BARE_ROOM} and swaps or clears one
 * spot at a time from a random room, keeping changes that bring the wishes
 * no further off.
 */
export function fewestRoomThings(
  guest: GuestVisit,
  owned: ReadonlySet<RoomThingId>,
  random: () => number,
  { climbs = CLIMBS, steps = CLIMB_STEPS }: RoomClimbLimits = {},
): FoundRoom | undefined {
  let fewest: FoundRoom | undefined;
  for (let climb = 0; climb < climbs; climb++) {
    let decor = BARE_ROOM;
    let score = roomScore(guest.wishes, decor);
    for (let step = 0; step < steps; step++) {
      const fresh = surpriseRoom(decor, owned, random).decor;
      const spot = drawFrom(SPOT_IDS, random);
      const next = withSpot(decor, spot, fresh[spot]);
      const nextScore = roomScore(guest.wishes, next);
      if (nextScore >= score) {
        decor = next;
        score = nextScore;
      }
    }
    const things = looseFilled(decor);
    if (
      judgeRoom(guest.wishes, decor).stars === MOST_STARS &&
      (fewest === undefined || things < fewest.things)
    ) {
      fewest = { things, decor };
    }
  }
  return fewest;
}
