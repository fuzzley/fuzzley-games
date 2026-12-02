// What the front door's card lists: each set of requests as a row, then the
// house guests, each its name, the stars it has given of the most it can,
// and each visit's number, its stars and whether it may be begun.

import type { VisitSet } from "@fz/dress-up/app/visit";
import { MOST_STARS } from "@fz/dress-up/rules/wishes";
import type { Progress } from "../../rules/game/game";
import { GUESTS } from "../../rules/visits/guests";
import { REQUESTS } from "../../rules/visits/requests";
import { REQUEST_SETS } from "../../rules/visits/sets";
import { type VisitKey, keyOf } from "../../rules/visits/visit";
import {
  type VisitEntry,
  isVisitOpen,
  starsOf,
} from "../../rules/visits/visits";

/** The word a request's tile is read by before its number. */
const REQUEST_WORD = "Request";

/** The word a guest's tile is read by before its number. */
const GUEST_WORD = "Guest";

/** The name of the guests' row, under the sets of requests. */
const GUESTS_NAME = "House guests";

/** Returns a row of visits as the card lists it, by its name and the word for one of its visits, for the stars each has given. */
function setOf(
  name: string,
  visitWord: string,
  entries: readonly VisitEntry[],
  stars: Progress["stars"],
): VisitSet<VisitKey> {
  const visits = entries.map((entry) => ({
    id: keyOf(entry.data),
    number: entry.number,
    stars: starsOf(stars, entry.data),
    open: isVisitOpen(stars, entry),
  }));
  const earned = visits.reduce((all, visit) => all + visit.stars, 0);
  return {
    name,
    note: `${String(earned)} of ${String(visits.length * MOST_STARS)} stars`,
    visitWord,
    visits,
  };
}

/** Returns each set of requests as the front door's card lists it, for the stars each request has given: "Opening day", "23 of 27 stars", and its requests, numbered 1 to 36 through the sets. */
export function requestSets(
  stars: Progress["stars"],
): readonly VisitSet<VisitKey>[] {
  return REQUEST_SETS.map((set) =>
    setOf(
      set.name,
      REQUEST_WORD,
      REQUESTS.filter((entry) => entry.set === set),
      stars,
    ),
  );
}

/** Returns the guests as the front door's card lists them, under the requests, for the stars each guest has given: "House guests", "5 of 18 stars", and the guests, numbered 1 to 6, each opening once the one before has a star. */
export function guestSet(stars: Progress["stars"]): VisitSet<VisitKey> {
  return setOf(GUESTS_NAME, GUEST_WORD, GUESTS, stars);
}
