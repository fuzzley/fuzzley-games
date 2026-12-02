// The dressing room's shelves as the request in play has them: each part
// it keeps as it is locked (decision 15), its tiles showing "Hat stays as
// is" as they shake their heads, and its shelf saying "This request keeps
// its hat." in place of its swatches.

import type { ShelfPart, ShelfTab } from "@fz/dress-up/app/shelf";
import type { Part } from "../../rules/game/game";
import { keptOn } from "../../rules/look/keeps";
import type { Kept } from "../../rules/visits/visit";
import { keptNotice } from "../../view/words/visit_words";
import { SHELF_TABS } from "../shelves/shelf_tabs";

/** Returns what of the look a part's shelf changes that a request keeps, or none where it may change it. */
export function keptPart(part: Part, keeps: readonly Kept[]): Kept | undefined {
  const kept = keptOn(part);
  return kept !== undefined && keeps.includes(kept) ? kept : undefined;
}

/** Returns the dressing room's tabs with each part a request keeps locked, with its notice, or the tabs as they stand where it keeps none. */
export function keptTabs(keeps: readonly Kept[]): readonly ShelfTab<Part>[] {
  if (keeps.length === 0) return SHELF_TABS;
  const lock = (part: ShelfPart<Part>): ShelfPart<Part> => {
    const kept = keptPart(part.id, keeps);
    return kept === undefined ? part : { ...part, kept: keptNotice(kept) };
  };
  return SHELF_TABS.map((tab) => {
    const [first, ...rest] = tab.parts;
    return { ...tab, parts: [lock(first), ...rest.map(lock)] };
  });
}
