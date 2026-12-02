// What a guest's wish asks of the guest room: each of the 8 things a room's
// wish asks, a function of the room's decor alone.

import { dyeOf } from "@fz/dress-up/rules/slots";
import { type Wishes, eachWish } from "@fz/dress-up/rules/wishes";
import type { DyeId } from "../catalog/dyes";
import { ROOM_THINGS } from "../catalog/room_things";
import { LOOSE_SPOTS, SPOT_IDS, type SpotId } from "../catalog/spots";
import type { StyleId } from "../catalog/styles";
import type { Decor, Placed } from "../house/decor";
import type { RoomWish, VisitWish } from "./wishes";

/** Returns the things a room holds, back to front. */
function placedIn(decor: Decor): readonly Placed[] {
  return SPOT_IDS.flatMap((spot) => decor[spot] ?? []);
}

/** Returns the dye a spot's thing shows, or none where the spot is bare. */
export function dyeIn(decor: Decor, spot: SpotId): DyeId | undefined {
  const placed = decor[spot];
  return placed === undefined ? undefined : dyeOf(placed, ROOM_THINGS);
}

/** Returns how many of the things a room holds have a style. */
export function styledCount(decor: Decor, style: StyleId): number {
  return placedIn(decor).filter(({ id }) => {
    const styles: readonly StyleId[] = ROOM_THINGS[id].styles;
    return styles.includes(style);
  }).length;
}

/** Returns how many of a room's spots hold a thing that shows a dye. */
export function dyedSpots(decor: Decor, dye: DyeId): number {
  return SPOT_IDS.filter((spot) => dyeIn(decor, spot) === dye).length;
}

/** Returns how many of a room's spots that may be left bare hold something. */
export function looseFilled(decor: Decor): number {
  return LOOSE_SPOTS.filter((spot) => decor[spot] !== undefined).length;
}

/** Returns whether the 2 spots a wish names hold things that show one dye. */
function sameDye(
  decor: Decor,
  [one, other]: readonly [SpotId, SpotId],
): boolean {
  const dye = dyeIn(decor, one);
  return dye !== undefined && dye === dyeIn(decor, other);
}

/** Returns whether a room grants a guest's wish. */
export function roomGrants(wish: RoomWish, decor: Decor): boolean {
  switch (wish.ask) {
    case "spot":
      return decor[wish.spot] !== undefined;
    case "bare":
      return decor[wish.spot] === undefined;
    case "thing":
      return placedIn(decor).some(({ id }) => id === wish.id);
    case "style":
      return styledCount(decor, wish.style) >= wish.count;
    case "noStyle":
      return styledCount(decor, wish.style) === 0;
    case "dye":
      return dyedSpots(decor, wish.dye) >= wish.count;
    case "sameDye":
      return sameDye(decor, wish.spots);
    case "full":
      return looseFilled(decor) === LOOSE_SPOTS.length;
  }
}

/** Returns which of a guest's 3 wishes a room grants, in their order, a secret one by the wish it keeps. */
export function roomGranted(
  wishes: Wishes<VisitWish<RoomWish>>,
  decor: Decor,
): Wishes<boolean> {
  return eachWish(wishes, ({ wish }) => roomGrants(wish, decor));
}
