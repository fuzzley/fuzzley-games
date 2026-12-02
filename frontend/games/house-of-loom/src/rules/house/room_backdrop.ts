// A room as a look's backdrop (decision 30), as Dress up and the backdrop's
// shelf stand a look in one: the room drawn as the house has it decorated,
// its lamps lit as they were.

import { isBackdropId } from "../catalog/backdrops";
import { type Look, roomOf } from "../look/look";
import type { Decor, House } from "./decor";

/** Returns the room a look stands in, as the house has it decorated, or null where it stands on a backdrop. */
export function decorBehind(look: Look, house: House): Decor | null {
  const { backdrop } = look;
  return isBackdropId(backdrop) ? null : house[roomOf(backdrop)];
}
