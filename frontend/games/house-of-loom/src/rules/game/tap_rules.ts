// The rules a tap is played by, worked out from the game: what the player
// owns, what the request in play keeps, and what a change does to the
// wishes of the visit in play, as the judge says it.

import type { WishTurn } from "@fz/dress-up/rules/wishes";
import { lookTurn, roomTurn } from "../judge/judge";
import { visitorOf } from "../judge/look_wishes";
import { ownedRoomThings, ownedTiles } from "../visits/gifts";
import { NO_KEEPS, keepsOf } from "../visits/requests";
import { visitEntry } from "../visits/visits";
import { NO_WISHES, type TapRules } from "./act";
import type { Game, InPlay } from "./game";

/** Returns the rules a tap on a game is played by, with the random Surprise me draws from: what the player owns, what the request in play keeps, and the turns of its wishes, or of the guest's in the guest room. */
export function tapRulesOf(game: Game, random: () => number): TapRules {
  const { stars } = game.progress;
  return {
    ...visitRulesOf(game.visit),
    owned: ownedTiles(stars),
    ownedRoomThings: ownedRoomThings(stars),
    random,
  };
}

/** Describes what of a tap's rules the visit in play gives: what it keeps, and the turns of its wishes. */
type VisitRules = Pick<TapRules, "keeps" | "turn" | "roomTurn">;

/** The rules where no visit is in play: nothing kept, and no wishes to turn. */
const NO_VISIT: VisitRules = {
  keeps: NO_KEEPS,
  turn: noTurn,
  roomTurn: noTurn,
};

/** Returns what of a tap's rules the visit in play gives: a request's parts kept and the turn of its wishes as the look changes, for the look the game kept it arriving in; a guest's as its room changes; or nothing where no visit is, or one the files no longer have. */
function visitRulesOf(inPlay: InPlay | undefined): VisitRules {
  if (inPlay === undefined) return NO_VISIT;
  const playing = visitEntry(inPlay.visit)?.data;
  switch (playing?.kind) {
    case "request":
      return {
        ...NO_VISIT,
        keeps: keepsOf(playing),
        turn: lookTurn(playing.wishes, visitorOf(playing, inPlay.arrived)),
      };
    case "guest":
      return { ...NO_VISIT, roomTurn: roomTurn(playing.wishes) };
    case undefined:
      return NO_VISIT;
  }
}

/** Returns what a change does where no visit's wishes are in play: nothing. */
function noTurn(): WishTurn {
  return NO_WISHES;
}
