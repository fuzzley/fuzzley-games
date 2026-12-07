// The dressing room's 7 tabs, as the design's screen stands them, each an
// icon over its word, with its parts: the fur's 4, the scene's 2, and one
// a tab for the rest.

import type { IconName } from "@fz/ui/icon";
import type { Part } from "../../rules/game/game";

/** Describes a part of a shelf, such as a slot: what one set of tiles offers, by its id and its name. */
export interface ShelfPart<P extends string> {
  readonly id: P;
  readonly name: string;
  /**
   * The words a click on one of its tiles shows where the game keeps the
   * part as it is, such as "Hat stays as is": its tiles shake at a click and
   * still play, for the game to refuse, and its tab shows a lock, as the
   * shelf's tab does where every part of it is kept.
   */
  readonly kept?: string;
}

/** Describes a tab of a shelf: its name, its icon and its parts, the first of which it opens. */
export interface ShelfTab<P extends string> {
  readonly name: string;
  readonly icon: IconName;
  readonly parts: readonly [ShelfPart<P>, ...ShelfPart<P>[]];
}

/** Returns whether every part of a tab is kept by the request in play, which locks the tab itself. */
export function isTabLocked<P extends string>(tab: ShelfTab<P>): boolean {
  return tab.parts.every((part) => part.kept !== undefined);
}

/** The dressing room's tabs, in the order they stand, each with its parts, the first of which it opens. */
export const SHELF_TABS = [
  {
    name: "Fur",
    icon: "fur",
    parts: [
      { id: "cut", name: "Cut" },
      { id: "dye", name: "Color" },
      { id: "pattern", name: "Pattern" },
      { id: "charge", name: "Static" },
    ],
  },
  { name: "Face", icon: "face", parts: [{ id: "face", name: "Face" }] },
  { name: "Hats", icon: "hat", parts: [{ id: "hat", name: "Hats" }] },
  {
    name: "Glasses",
    icon: "glasses",
    parts: [{ id: "glasses", name: "Glasses" }],
  },
  { name: "Neck", icon: "scarf", parts: [{ id: "neck", name: "Neck" }] },
  {
    name: "Clingers",
    icon: "clinger",
    parts: [{ id: "clingers", name: "Clingers" }],
  },
  {
    name: "Scene",
    icon: "scene",
    parts: [
      { id: "seat", name: "Seat" },
      { id: "backdrop", name: "Backdrop" },
    ],
  },
] as const satisfies readonly ShelfTab<Part>[];
