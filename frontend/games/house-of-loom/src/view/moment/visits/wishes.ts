// What a change does to the wishes of the visit in play, laid over the
// moment it plays as from when the change lands, as the sketch's change()
// and decorate() hand it to their cheer(): the wishes it grants cheered,
// or, where it grants none, the first it breaks minded or sighed over.
// Undo and Restart change the look or the room quietly, as the sketch's
// do.

import type { WishTurn } from "@fz/dress-up/rules/wishes";
import { SPOT_IDS, type SpotId } from "../../../rules/catalog/spots";
import type { Decor } from "../../../rules/house/decor";
import type { Change } from "../../../rules/game/change";
import type { StageAtTap } from "../build";
import type { FeelTuning } from "../feel";
import type { Motion } from "../less_motion";
import type { Moment } from "../moment";
import { cheered } from "./cheer";
import { minded, sighed } from "./minds";

/** Describes a change that may grant or break a visit's wishes. */
export type WishChange = Extract<Change, { readonly wishes: WishTurn }>;

/** The spots a thing lands in flat, with no drop, as the sketch's denTile() has them: the walls, the floor and a rug. */
const FLAT_SPOTS: ReadonlySet<SpotId> = new Set<SpotId>([
  "walls",
  "floor",
  "rug",
]);

/**
 * Returns the moment a tap's change plays as with what it did to the
 * wishes of the visit in play laid over it, in a motion: the wishes it
 * grants cheered, or, where it grants none, the visitor minding the first
 * it breaks, or sighing over it where it doesn't mind. A change with no
 * wishes, or one that plays quietly, as Undo and Restart do, or with no
 * visit in play, is left as it is.
 */
export function withWishes(
  moment: Moment,
  change: Change,
  stage: StageAtTap,
  feel: FeelTuning,
  motion: Motion,
): Moment {
  const { judged } = stage;
  if (!("wishes" in change) || isQuiet(change) || judged === undefined) {
    return moment;
  }
  const { ticked, unticked } = change.wishes;
  const landedMs = landsAt(change, moment, stage, feel, motion);
  if (ticked.length > 0) {
    return cheered(moment, ticked.length, judged, landedMs, feel, motion);
  }
  if (change.wishes.minded) {
    return minded(moment, landedMs, feel, motion);
  }
  return unticked.length > 0 ? sighed(moment, landedMs, feel) : moment;
}

/** Returns whether a change plays with its wishes silent: Undo, and Restart, of a look or a room. */
function isQuiet(change: WishChange): boolean {
  return (
    (change.kind === "look" || change.kind === "decor") &&
    (change.how === "undo" || change.how === "restart")
  );
}

/**
 * Returns when, from the tap, a change has landed, which what it does to
 * the wishes plays from: in the dressing room as the moment it plays as
 * shows it, but for a charge stepped, which shows at once, as its spring
 * reaches the level, and Surprise me, once its new look's things have
 * sprung on, as the sketch's act() has them; in a room, where a thing
 * shows as it starts to drop, once it has dropped, as the sketch's act()
 * has it.
 */
export function landsAt(
  change: WishChange,
  moment: Moment,
  stage: StageAtTap,
  feel: FeelTuning,
  motion: Motion,
): number {
  const shownMs = moment.shows.at(-1)?.atMs ?? 0;
  if (motion === "less") {
    return shownMs;
  }
  switch (change.kind) {
    case "charge":
      return stage.held === undefined
        ? feel.chargeMs * feel.chargeLandsFor
        : shownMs;
    case "look":
      return change.how === "surprise"
        ? shownMs + feel.surpriseLandsMs
        : shownMs;
    case "place":
      if (change.is === undefined) {
        return shownMs;
      }
      return FLAT_SPOTS.has(change.spot)
        ? feel.pressMs
        : feel.pressMs + feel.dropMs;
    case "decor":
      return change.how === "surprise"
        ? feel.poofMs +
            filledSpots(change.is) * feel.roomSurpriseGapMs +
            feel.dropMs
        : shownMs;
    case "wear":
    case "cling":
    case "shake":
    case "dye":
    case "pattern":
    case "cut":
    case "backdrop":
    case "tint":
      return shownMs;
  }
}

/** Returns how many of a room's spots hold something, its walls and floor among them. */
function filledSpots(decor: Decor): number {
  return SPOT_IDS.filter((spot) => decor[spot] !== undefined).length;
}
