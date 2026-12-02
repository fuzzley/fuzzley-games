// The house as a game finds it: each room decorated as the catalog's rooms
// start, 5 furnished and the guest room bare.

import { recordOf } from "@fz/core/records";
import { ROOMS, ROOM_IDS } from "../catalog/rooms";
import type { House } from "./decor";

/** The house as a game finds it, each room as it starts. */
export const NEW_HOUSE: House = recordOf(ROOM_IDS, (room) => ROOMS[room].decor);
