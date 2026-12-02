// What stands behind the fuzzball, as the design's stageSvg() draws it: a
// backdrop of the wardrobe's, or a room, decorated as the moment shows it
// or as the house keeps it; and the point each of a room's things turns
// and scales about as a moment moves it.

import { type BackdropId, isBackdropId } from "../../rules/catalog/backdrops";
import type { SpotId } from "../../rules/catalog/spots";
import type { Decor } from "../../rules/house/decor";
import { type Look, roomOf } from "../../rules/look/look";
import type { Moment, Pivot } from "../moment/moment";
import type { OnStage } from "./stage_view";

/**
 * Returns what stands behind the fuzzball: the room it stands small in, as
 * a moment shows it where it shows one, or a look's backdrop, of the
 * wardrobe's or a room of the house as it is decorated.
 */
export function behindOf(
  on: OnStage,
  look: Look,
  decor: Decor | undefined,
): BackdropId | Decor {
  if (on.kind === "room") return decor ?? on.decor;
  const { backdrop } = look;
  return isBackdropId(backdrop) ? backdrop : on.house[roomOf(backdrop)];
}

/** Returns the point a room's thing in a spot turns and scales about as a moment plays, or at rest for none: its middle, where the moment moves it not. */
export function pivotIn(moment: Moment | null, spot: SpotId): Pivot {
  return moment?.spots[spot]?.about ?? "middle";
}
