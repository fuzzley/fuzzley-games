// What the announcer says of a tap beside the words for its change, where
// a visit is in play or was: the wishes the tap granted and broke, as the
// chips show them, and a visit the player ended by leaving it.

import { wishTurnWords } from "@fz/dress-up/app/wishes";
import { visiting } from "../../rules/game/act_visits";
import type { Change } from "../../rules/game/change";
import type { Game } from "../../rules/game/game";
import { visitEntry } from "../../rules/visits/visits";
import { endedWords } from "../../view/words/visit_words";

/** Returns what is said of a visit ended by a tap, which it was in play before and isn't after: "Request 2 ended.", or nothing. */
function endedBy(was: Game, is: Game): string {
  if (was.visit === undefined || is.visit !== undefined) return "";
  const entry = visitEntry(was.visit.visit);
  return entry === undefined ? "" : endedWords(entry.data, entry.number);
}

/** Returns what is said of the wishes of the visit in play a change granted and broke, "A hat: granted. 1 of 3.", or nothing. */
function wishesTurned(change: Change, is: Game): string {
  if (!("wishes" in change)) return "";
  const playing = visiting(is);
  return playing === undefined
    ? ""
    : wishTurnWords(
        playing.entry.data.wishes,
        change.wishes,
        playing.judged.granted,
      );
}

/**
 * Returns what the announcer says of a tap from a game to the next, in
 * one announcement, since it says one thing at a time: the words for its
 * change, then a visit it ended, then the wishes it turned, as "Beanie on.
 * A hat: granted. 1 of 3." or "Parlor. Request 2 ended."; or null where
 * none of them says anything.
 */
export function visitAnnouncement(
  said: string | null,
  change: Change,
  was: Game,
  is: Game,
): string | null {
  const words = [said ?? "", endedBy(was, is), wishesTurned(change, is)]
    .filter((part) => part !== "")
    .join(" ");
  return words === "" ? null : words;
}
