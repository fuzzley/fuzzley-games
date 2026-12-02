// The house's drawings by its room things' ids, as a tile shows each and a
// room draws it in its spot. It is a module of its own, which the shell and
// the scene load by `import()` as the house card or a room first shows, so
// what a demo downloads doesn't grow with the house. A drawing whose art
// package hasn't landed is a stand-in, at the thing's view box as the design
// draws it, listed as `room:<id>` in `STAND_INS`.

import type { RoomThingId } from "../../../rules/catalog/room_things";
import { type ThingDrawing, standIn } from "../drawing";
import { WALLS_ART } from "./walls";

/** The house's drawings, each room thing's in the order the catalog lists them, in a room's units at the place its spot gives it. */
export const ROOM_ART = {
  ...WALLS_ART,
  boards: standIn([0, 145, 55]),
  checkers: standIn([0, 145, 55]),
  carpet: standIn([0, 145, 55]),
  mat: standIn([0, 145, 55]),
  squareWindow: standIn([-108, -98, 64]),
  roundWindow: standIn([-108, -98, 62]),
  archedWindow: standIn([-108, -95, 59]),
  shutters: standIn([-108, -98, 66]),
  moonWindow: standIn([-108, -98, 60]),
  windowBox: standIn([-108, -98, 61]),
  tapestry: standIn([110, -110, 52]),
  portrait: standIn([110, -106, 54]),
  clock: standIn([110, -106, 50]),
  yarnShelf: standIn([111, -105, 57]),
  bunting: standIn([112, -122, 60]),
  mirror: standIn([110, -105, 56]),
  cobweb: standIn([106, -108, 55]),
  pennant: standIn([113, -108, 56]),
  starMap: standIn([110, -108, 54]),
  pendant: standIn([0, -159, 45]),
  paperLantern: standIn([0, -159, 45]),
  starMobile: standIn([0, -160, 55]),
  hangingPlant: standIn([0, -159, 47]),
  flags: standIn([0, -170, 67]),
  chandelier: standIn([0, -160, 55]),
  paperBats: standIn([0, -161, 63]),
  roundRug: standIn([0, 154, 134]),
  braided: standIn([0, 154, 134]),
  runner: standIn([0, 154, 134]),
  starRug: standIn([0, 154, 134]),
  flowerRug: standIn([0, 154, 134]),
  patchwork: standIn([0, 154, 134]),
  shag: standIn([0, 154, 134]),
  sofa: standIn([-134, 110, 70]),
  bed: standIn([-134, 98, 70]),
  loom: standIn([-134, 60, 100]),
  stove: standIn([-134, 90, 72]),
  tub: standIn([-134, 104, 70]),
  bookshelf: standIn([-134, 60, 100]),
  teaTable: standIn([-134, 106, 66]),
  toyChest: standIn([-134, 102, 68]),
  wardrobe: standIn([-134, 60, 100]),
  goal: standIn([-134, 106, 70]),
  deckChair: standIn([-132, 96, 68]),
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
