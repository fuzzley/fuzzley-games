// What the backdrop's shelf does to a look: stands it on one of the 9
// backdrops, or in a room of the house.

import type { Look, Setting } from "./look";
import type { Restyled } from "./restyled";

/** Returns a look stood somewhere else, on a backdrop or in a room, or null where it stands there already. */
export function standOn(look: Look, backdrop: Setting): Restyled | null {
  if (look.backdrop === backdrop) return null;
  return {
    look: { ...look, backdrop },
    change: { kind: "backdrop", was: look.backdrop, is: backdrop },
  };
}
