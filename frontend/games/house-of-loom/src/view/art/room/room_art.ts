// The house's drawings by its room things' ids, as a tile shows each and a
// room draws it in its spot. It is a module of its own, which the shell and
// the scene load by `import()` as the house card or a room first shows, so
// what a demo downloads doesn't grow with the house. A drawing whose art
// package hasn't landed is a stand-in, at the thing's view box as the design
// draws it, listed as `room:<id>` in `STAND_INS`.

import type { RoomThingId } from "../../../rules/catalog/room_things";
import { type ThingDrawing, standIn } from "../drawing";
import { ABOVE_ART } from "./above";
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
  floorLamp: standIn([148, 82, 78]),
  plant: standIn([148, 88, 70]),
  yarnBasket: standIn([148, 112, 52]),
  vase: standIn([148, 90, 68]),
  cactus: standIn([148, 92, 68]),
  telescope: standIn([148, 85, 76]),
  jackLantern: standIn([148, 116, 54]),
  ballBin: standIn([148, 104, 56]),
  rockingHorse: standIn([148, 104, 56]),
} as const satisfies Readonly<Record<RoomThingId, ThingDrawing>>;
