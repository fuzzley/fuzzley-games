// How a room is decorated, and the house's 6 rooms. A room's decor is kept,
// so a spot it leaves out is one that holds nothing.

import type { Placed as PlacedOf } from "@fz/dress-up/rules/slots";
import type { DyeId } from "../catalog/dyes";
import type { RoomId } from "../catalog/rooms";
import type { RoomThingId } from "../catalog/room_things";

/** Describes a thing in a room's spot, with the dye it was given where not its own, and `lit` while its light is on. */
export interface Placed extends PlacedOf<RoomThingId, DyeId> {
  readonly lit?: true;
}

/** Describes a room's decor: a thing in each of its spots, its walls and floor always. */
export interface Decor {
  readonly walls: Placed;
  readonly floor: Placed;
  readonly window?: Placed;
  readonly hanging?: Placed;
  readonly above?: Placed;
  readonly rug?: Placed;
  readonly big?: Placed;
  readonly corner?: Placed;
}

/** Describes the house: each room's decor. */
export type House = Readonly<Record<RoomId, Decor>>;
