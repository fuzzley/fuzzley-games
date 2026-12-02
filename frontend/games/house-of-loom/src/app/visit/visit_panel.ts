// What the top panel says of the visit in play, as the design's
// drawStrip() has it, where the place it shows is where the visit is
// played: the line over its name, its name and what it says, its wishes as
// they stand, and what it keeps; all but its wishes' standing as the sheet
// it arrives with says them too.

import type { ChipWish } from "@fz/dress-up/app/wishes";
import type { Wishes } from "@fz/dress-up/rules/wishes";
import { playsIn, visiting } from "../../rules/game/act_visits";
import type { Game } from "../../rules/game/game";
import { placeShown } from "../../rules/game/places";
import { keepsOf } from "../../rules/visits/requests";
import type { Visit } from "../../rules/visits/visit";
import { keptWords, visitLine } from "../../view/words/visit_words";

/** Describes what the top panel and the sheet a visit arrives with both say of it: "Request 2" over its name, what it says, its wishes, and what it keeps, or null where it keeps nothing. */
export interface VisitTold {
  readonly line: string;
  readonly name: string;
  readonly says: string;
  readonly wishes: Wishes<ChipWish>;
  readonly keeps: string | null;
}

/** Describes what the top panel says of the visit in play: what it tells of any visit, and which of its wishes are granted. */
export interface VisitPanel extends VisitTold {
  readonly granted: Wishes<boolean>;
}

/** Returns what the top panel and the sheet a visit arrives with both say of it. */
export function visitTold(visit: Visit): VisitTold {
  return {
    line: visitLine(visit),
    name: visit.name,
    says: visit.says,
    wishes: visit.wishes,
    keeps: keptWords(keepsOf(visit)),
  };
}

/** Returns what the top panel says of the visit in play, its wishes granted at once as the game stands, or null where none is in play or the place the panel shows isn't where it is played. */
export function visitPanel(game: Game): VisitPanel | null {
  const playing = visiting(game);
  if (playing === undefined) return null;
  const visit = playing.entry.data;
  if (!playsIn(placeShown(game.place), visit)) return null;
  return { ...visitTold(visit), granted: playing.judged.granted };
}
