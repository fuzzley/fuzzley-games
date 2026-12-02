// A visit judged: a request's wishes against a look, a guest's against the
// guest room, and what a change of either did to them, as a tap's rules
// take it.

import type { Judged, WishTurn, Wishes } from "@fz/dress-up/rules/wishes";
import { eachWish, judged, wishTurn } from "@fz/dress-up/rules/wishes";
import type { Decor } from "../house/decor";
import type { Look } from "../look/look";
import { type Visitor, lookGranted } from "./look_wishes";
import { MINDS, ROOM_MINDS } from "./minds";
import { roomGranted } from "./room_wishes";
import type { LookWish, RoomWish, VisitWish } from "./wishes";

/** Returns a request judged against a look, for a visitor: which of its wishes the look grants, and its stars. */
export function judgeLook(
  wishes: Wishes<VisitWish<LookWish>>,
  look: Look,
  visitor: Visitor,
): Judged {
  return judged(lookGranted(wishes, look, visitor));
}

/** Returns a guest judged against its room: which of its wishes the room grants, and its stars. */
export function judgeRoom(
  wishes: Wishes<VisitWish<RoomWish>>,
  decor: Decor,
): Judged {
  return judged(roomGranted(wishes, decor));
}

/** Returns what a change of the look does to a request's wishes, for a visitor: those it grants and breaks, and whether the fuzzball minds. */
export function lookTurn(
  wishes: Wishes<VisitWish<LookWish>>,
  visitor: Visitor,
): (was: Look, is: Look) => WishTurn {
  const kinds = eachWish(wishes, ({ wish }) => wish.kind);
  return (was, is) =>
    wishTurn(
      lookGranted(wishes, was, visitor),
      lookGranted(wishes, is, visitor),
      kinds,
      MINDS,
    );
}

/** Returns what a change of the guest room does to a guest's wishes: those it grants and breaks, and whether the guest minds. */
export function roomTurn(
  wishes: Wishes<VisitWish<RoomWish>>,
): (was: Decor, is: Decor) => WishTurn {
  const kinds = eachWish(wishes, ({ wish }) => wish.ask);
  return (was, is) =>
    wishTurn(
      roomGranted(wishes, was),
      roomGranted(wishes, is),
      kinds,
      ROOM_MINDS,
    );
}
