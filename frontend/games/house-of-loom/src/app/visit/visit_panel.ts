// What the top panel says of the visit in play, as the design's
// drawStrip() has it, where the place it shows is where the visit is
// played: the line over its name, its name and what it says, its wishes as
// they stand, and what it keeps.

import type { ChipWish } from "@fz/dress-up/app/wishes";
import type { Wishes } from "@fz/dress-up/rules/wishes";
import { playsIn, visiting } from "../../rules/game/act_visits";
import type { Game } from "../../rules/game/game";
import { placeShown } from "../../rules/game/places";
import { keepsOf } from "../../rules/visits/requests";
import { keptWords, visitLine } from "../../view/words/visit_words";

/** Describes what the top panel says of the visit in play: "Request 2" over its name, what it says, its wishes and which are granted, and what it keeps, or null where it keeps nothing. */
export interface VisitPanel {
  readonly line: string;
  readonly name: string;
  readonly says: string;
  readonly wishes: Wishes<ChipWish>;
  readonly granted: Wishes<boolean>;
  readonly keeps: string | null;
}

/** Returns what the top panel says of the visit in play, its wishes granted at once as the game stands, or null where none is in play or the place the panel shows isn't where it is played. */
export function visitPanel(game: Game): VisitPanel | null {
  const playing = visiting(game);
  if (playing === undefined) return null;
  const { data: visit, number } = playing.entry;
  if (!playsIn(placeShown(game.place), visit)) return null;
  return {
    line: visitLine(visit, number),
    name: visit.name,
    says: visit.says,
    wishes: visit.wishes,
    granted: playing.judged.granted,
    keeps: keptWords(keepsOf(visit)),
  };
}
