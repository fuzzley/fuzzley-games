// A game with a guest staying, for a spec that plays a tap in the guest
// room while a guest is in play there.

import { gameBegun } from "../rules/game/act";
import type { Game } from "../rules/game/game";
import { GUEST_ROOM } from "../rules/house/guest_room";
import { NEW_HOUSE } from "../rules/house/new_house";
import { BARE } from "../rules/look/look";
import type { VisitKey } from "../rules/visits/visit";

/** Returns a game begun with a guest staying in the guest room as the room starts, the furniture's shelf open. */
export function guestStaying(visit: VisitKey): Game {
  return {
    ...gameBegun(NEW_HOUSE),
    place: { kind: "room", room: GUEST_ROOM, part: "big" },
    visit: { visit, arrived: BARE },
  };
}
