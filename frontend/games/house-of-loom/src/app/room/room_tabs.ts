// A room's 7 tabs, as the design's screen stands them, each an icon over
// its word, with its spots: the walls' 2, and one a tab for the rest,
// named as its spot is.

import { SPOT_NAMES, type SpotId } from "../../rules/catalog/spots";
import type { ShelfTab } from "../shelves/shelf.component";

/** A room's tabs, in the order they stand, each with its spots, the first of which it opens. */
export const ROOM_TABS = [
  {
    name: "Walls",
    icon: "walls",
    parts: [
      { id: "walls", name: SPOT_NAMES.walls },
      { id: "floor", name: SPOT_NAMES.floor },
    ],
  },
  {
    name: SPOT_NAMES.rug,
    icon: "rug",
    parts: [{ id: "rug", name: SPOT_NAMES.rug }],
  },
  {
    name: SPOT_NAMES.window,
    icon: "window",
    parts: [{ id: "window", name: SPOT_NAMES.window }],
  },
  {
    name: SPOT_NAMES.hanging,
    icon: "wall-hanging",
    parts: [{ id: "hanging", name: SPOT_NAMES.hanging }],
  },
  {
    name: SPOT_NAMES.big,
    icon: "furniture",
    parts: [{ id: "big", name: SPOT_NAMES.big }],
  },
  {
    name: SPOT_NAMES.corner,
    icon: "corner",
    parts: [{ id: "corner", name: SPOT_NAMES.corner }],
  },
  {
    name: SPOT_NAMES.above,
    icon: "above",
    parts: [{ id: "above", name: SPOT_NAMES.above }],
  },
] as const satisfies readonly ShelfTab<SpotId>[];
