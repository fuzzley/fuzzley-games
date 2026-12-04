// The dressing room's 7 tabs, as the design's screen stands them, each an
// icon over its word, with its parts: the fur's 4, the scene's 2, and one
// a tab for the rest.

import type { ShelfTab } from "@fz/dress-up/app/shelf";
import type { Part } from "../../rules/game/game";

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
