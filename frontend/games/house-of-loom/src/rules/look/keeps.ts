// What a request keeps: a part of the look it won't have changed, whose
// shelf is locked. Every tile, Nothing and swatch on that shelf is
// refused, a swatch on the pattern's shelf where the fur is kept among
// them, and for kept fur the fuzzball's charge, held, let go or stepped.

import type { Part } from "../game/game";
import type { Kept } from "../visits/visit";
import type { Look } from "./look";
import { type Restyled, refused } from "./restyled";

/** Returns the part of a look a shelf changes that a request may keep: the fur, for each of the fur's shelves, a slot, for its own, or none, for the clingers and the backdrop. */
export function keptOn(part: Part): Kept | undefined {
  switch (part) {
    case "cut":
    case "dye":
    case "pattern":
    case "charge":
      return "fur";
    case "hat":
    case "glasses":
    case "neck":
    case "face":
    case "seat":
      return part;
    case "clingers":
    case "backdrop":
      return undefined;
  }
}

/** Returns a tap on a shelf refused, the look as it was, where the request in play keeps what the shelf changes, or null where it may change it. */
export function refusedIfKept(
  look: Look,
  part: Part,
  keeps: readonly Kept[],
): Restyled | null {
  const kept = keptOn(part);
  if (kept === undefined || !keeps.includes(kept)) return null;
  return refused(look, { why: "kept", kept });
}
