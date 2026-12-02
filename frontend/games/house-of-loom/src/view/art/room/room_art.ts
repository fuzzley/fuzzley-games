// The house's drawings by its room things' ids, as a tile shows each and a
// room draws it in its spot. It is a module of its own, which the shell and
// the scene load by `import()` as the house card or a room first shows, so
// what a demo downloads doesn't grow with the house. A drawing whose art
// package hasn't landed is a stand-in, at the thing's view box as the design
// draws it, listed as `room:<id>` in `STAND_INS`.

import type { RoomThingId } from "../../../rules/catalog/room_things";
import type { ThingDrawing } from "../drawing";
import { ABOVE_ART } from "./above";
import { CORNER_ART } from "./corner";
import { FLOOR_ART } from "./floors";
import { FURNITURE_ART } from "./furniture";
import { RUG_ART } from "./rugs";
import { HANGING_ART } from "./wall";
import { WALLS_ART } from "./walls";
import { WINDOW_ART } from "./windows";

/** The house's drawings, each room thing's in the order the catalog lists them, in a room's units at the place its spot gives it. */
export const ROOM_ART = {
  ...WALLS_ART,
  ...FLOOR_ART,
  ...WINDOW_ART,
  ...HANGING_ART,
  ...ABOVE_ART,
  ...RUG_ART,
  ...FURNITURE_ART,
  ...CORNER_ART,
} as const satisfies Readonly<Record<RoomThingId, ThingDrawing>>;
