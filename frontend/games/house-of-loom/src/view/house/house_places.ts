// Where the house card lays its places, as the design's drawCard() lays
// them: the Loom room and the Guest room under the roof, the Bedroom, the
// Dressing room and the Bath on the floor below, and the Parlor, the Front
// door and the Kitchen on the ground, each a tile, its picture over its
// name, in a cutaway the shell scales to the card as a whole.

import { itemAt, recordOf } from "@fz/core/records";
import type { Area } from "@fz/phaser/shapes";
import type { RoomId } from "../../rules/catalog/rooms";
import {
  type CutawayPlace,
  DOOR_MAT,
  FLOORS,
  floorTops,
} from "../art/house_card";
import { ROOM_SIDE } from "../art/room/plan";

/** The house card's floors, top to bottom, each place's tile on it left to right: each room of the house, the dressing room and the front door. */
export const HOUSE_FLOORS = [
  ["loomRoom", "guestRoom"],
  ["bedroom", "dressingRoom", "bath"],
  ["parlor", "frontDoor", "kitchen"],
] as const satisfies readonly (readonly (
  RoomId | "dressingRoom" | "frontDoor"
)[])[];

/** A place the house card shows a tile for, on one of its floors. */
export type HousePlace = (typeof HOUSE_FLOORS)[number][number];

/** Every place the house card shows, floor by floor, top to bottom. */
export const HOUSE_PLACES: readonly HousePlace[] = HOUSE_FLOORS.flat();

/**
 * Where the cutaway lays its tiles, in its own units, as the design's card
 * 350 wide lays them: the roof's eaves 14 past the tiles each side, and its
 * ridge 34 over the top floor's.
 */
export const CUTAWAY_PLACE = {
  left: 14,
  top: 34,
  size: 98,
  gap: 8,
} as const satisfies CutawayPlace;

/** How round a tile's picture's corners are, in the cutaway's units. */
const TILE_CORNER = 10;

/** How round a tile's picture is, as a share of its side. */
export const TILE_ROUNDING = TILE_CORNER / CUTAWAY_PLACE.size;

/** How far a tile's name may reach past its picture each side, as a share of its side: half the gap to the next tile, as the design's card centers a name under its tile. */
export const NAME_REACH = CUTAWAY_PLACE.gap / 2 / CUTAWAY_PLACE.size;

/** How far the walls reach past the ground floor's names, in the cutaway's units, as the eaves reach past the top floor's tiles. */
const WALLS_PAST = 6;

/** How far short of the next floor a tile's name stops, in the cutaway's units, as the design's tiles do. */
const SHORT_OF_NEXT = 4;

/** The top of each floor's tiles in the cutaway, the top floor's first. */
const TOPS = floorTops(CUTAWAY_PLACE);

/** The cutaway's box, in its units: from one eave to the other, and from the roof's ridge to the walls' foot. */
export const CUTAWAY_BOX = {
  width:
    2 * CUTAWAY_PLACE.left + 3 * CUTAWAY_PLACE.size + 2 * CUTAWAY_PLACE.gap,
  height: TOPS[2] + CUTAWAY_PLACE.size + FLOORS.nameLine + WALLS_PAST,
} as const;

/** How tall the line of each floor's names is, the top floor's first. */
const NAME_LINES = [FLOORS.attic, FLOORS.nameLine, FLOORS.nameLine] as const;

/** Describes where a place's tile lies in the cutaway, in its units: the whole tile, its picture over its name, and the square its picture fills. */
export interface HouseTile {
  readonly tile: Area;
  readonly picture: Area;
}

/** Returns where a place's tile lies: on its floor, the floor's tiles centered on the cutaway a gap apart, reaching down over its name to 4 short of the next floor. */
function tileOf(place: HousePlace): HouseTile {
  const { size, gap } = CUTAWAY_PLACE;
  const row = HOUSE_FLOORS.findIndex((floor) =>
    floor.some((each) => each === place),
  );
  const floor: readonly HousePlace[] = itemAt(HOUSE_FLOORS, row);
  const width = floor.length * size + (floor.length - 1) * gap;
  const x =
    CUTAWAY_BOX.width / 2 - width / 2 + floor.indexOf(place) * (size + gap);
  const y = itemAt(TOPS, row);
  const name = itemAt(NAME_LINES, row) - SHORT_OF_NEXT;
  return {
    tile: { x, y, width: size, height: size + name },
    picture: { x, y, width: size, height: size },
  };
}

/** Where each place's tile lies in the cutaway, in its units. */
export const HOUSE_TILES: Readonly<Record<HousePlace, HouseTile>> = recordOf(
  HOUSE_PLACES,
  tileOf,
);

/** Where the door's mat lies on the front door's picture, as shares of its side from its top left corner, for the shell to show the stars a game has earned on it. */
export const MAT_ON_DOOR = {
  x: DOOR_MAT.x / ROOM_SIDE + 0.5,
  y: DOOR_MAT.y / ROOM_SIDE + 0.5,
  width: DOOR_MAT.width / ROOM_SIDE,
  height: DOOR_MAT.height / ROOM_SIDE,
} as const satisfies Area;
