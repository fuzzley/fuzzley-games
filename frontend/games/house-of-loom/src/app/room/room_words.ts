// What a room's open shelf says over its tiles, as the design's
// drawShelf() has it: over a spot whose tab has no other, the thing in it
// and its styles, or "Nothing here"; and the dye the thing in it shows,
// which the swatches change.

import { ROOM_THINGS } from "../../rules/catalog/room_things";
import type { SpotId } from "../../rules/catalog/spots";
import { styleWords } from "../../rules/catalog/styles";
import type { Decor } from "../../rules/house/decor";
import { dyeOf } from "@fz/dress-up/rules/slots";
import { type ShelfWords, dyeing } from "../shelves/shelf_words";
import { ROOM_TABS } from "./room_tabs";

/** What the title of a spot's shelf says while it holds nothing. */
export const NOTHING_HERE = "Nothing here";

/** Returns whether a spot's tab holds it alone, as its title shows only then, the tab's spots taking that row otherwise. */
function aloneOnItsTab(spot: SpotId): boolean {
  return ROOM_TABS.some(
    ({ parts }) => parts.length === 1 && parts[0].id === spot,
  );
}

/** Returns what a spot's shelf says over its tiles, for a room as it is decorated. */
export function roomWords(spot: SpotId, decor: Decor): ShelfWords {
  const said = { title: null, line: null, dye: null, shake: false };
  const placed = decor[spot];
  if (placed === undefined) {
    return { ...said, title: { name: NOTHING_HERE, styles: "" } };
  }
  const thing = ROOM_THINGS[placed.id];
  const dye = dyeing(dyeOf(placed, ROOM_THINGS), `${thing.name} color`);
  if (!aloneOnItsTab(spot)) return { ...said, dye };
  return {
    ...said,
    dye,
    title: {
      name: thing.name,
      styles: styleWords(thing.styles),
    },
  };
}
