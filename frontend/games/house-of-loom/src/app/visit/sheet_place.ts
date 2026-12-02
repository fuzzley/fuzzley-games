// Where a visit's sheets show: only while the visit is in play and the
// player is where it is played, so a sheet that rose under the house card
// waits there; and where on the page, as its layout leaves the stage in
// view.

import type { SheetSide } from "@fz/dress-up/app/visit";
import { playsIn } from "../../rules/game/act_visits";
import type { Game } from "../../rules/game/game";
import { type Visit, keyOf } from "../../rules/visits/visit";

/** Returns whether a visit's sheets may show: it is the one in play, and the player is where it is played. */
export function shownHere(game: Game, visit: Visit): boolean {
  return game.visit?.visit === keyOf(visit) && playsIn(game.place, visit);
}

/** Returns where a sheet stands: in the middle on a screen held upright, at the end, beside the stage, on one on its side. */
export function sheetSide(portrait: boolean): SheetSide {
  return portrait ? "middle" : "end";
}
