// The stage as a tap lands written short, from looks and rooms written
// short, so a moment's spec reads as the design does.

import type { WishTurn } from "@fz/dress-up/rules/wishes";
import type { RoomId } from "../rules/catalog/rooms";
import type { StageAtTap } from "../view/moment/build";
import { type ShortLook, lookOf } from "./looks";
import { type ShortDecor, decorOf } from "./rooms";

/** A tap that grants no wish and breaks none. */
export const NO_WISHES: WishTurn = { ticked: [], unticked: [], minded: false };

/** Describes what of the stage at a tap a spec may give beside its looks. */
export type TapMore = Partial<Pick<StageAtTap, "tile" | "held" | "judged">>;

/**
 * Returns the stage on the dressing room's floor as a tap lands, from the
 * look it showed and the look the tap led to, written short: tapped on no
 * tile, ending no hold and with no visit in play, unless given.
 */
export function tapOn(
  was: ShortLook,
  is: ShortLook,
  more: TapMore = {},
): StageAtTap {
  return {
    was: { look: lookOf(was), decor: undefined },
    is: { look: lookOf(is), decor: undefined },
    tile: undefined,
    held: undefined,
    judged: undefined,
    ...more,
  };
}

/**
 * Returns the stage in a room as a tap lands, from the room as it showed
 * and as the tap left it, written short, the fuzzball standing in it in a
 * look written short, the plain one unless given: tapped on no tile,
 * ending no hold and with no visit in play.
 */
export function tapIn(
  was: ShortDecor,
  is: ShortDecor,
  look: ShortLook = {},
): StageAtTap {
  const standing = lookOf(look);
  return {
    was: { look: standing, decor: decorOf(was) },
    is: { look: standing, decor: decorOf(is) },
    tile: undefined,
    held: undefined,
    judged: undefined,
  };
}

/**
 * Returns the stage as Dress up lands, from the room the fuzzball stood in,
 * written short, and its look written short, the plain one unless given:
 * the look then in the dressing room, the room its backdrop, tapped on no
 * tile, ending no hold and with no visit in play.
 */
export function dressedUpIn(
  room: RoomId,
  decor: ShortDecor,
  look: ShortLook = {},
): StageAtTap {
  const standing = lookOf(look);
  return {
    was: { look: standing, decor: decorOf(decor) },
    is: { look: { ...standing, backdrop: `room:${room}` }, decor: undefined },
    tile: undefined,
    held: undefined,
    judged: undefined,
  };
}
