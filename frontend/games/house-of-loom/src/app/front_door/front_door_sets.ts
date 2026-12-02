// What the front door's card lists: each set of requests as a row, its
// name, the stars it has given of the most it can, and each request's
// number through the sets, its stars and whether it may be begun.

import type { VisitSet } from "@fz/dress-up/app/visit";
import { MOST_STARS } from "@fz/dress-up/rules/wishes";
import type { Progress } from "../../rules/game/game";
import { REQUESTS } from "../../rules/visits/requests";
import { REQUEST_SETS } from "../../rules/visits/sets";
import { type VisitKey, keyOf } from "../../rules/visits/visit";
import { isVisitOpen, starsOf } from "../../rules/visits/visits";

/** The word a request's tile is read by before its number. */
const REQUEST_WORD = "Request";

/** Returns each set of requests as the front door's card lists it, for the stars each request has given: "Opening day", "23 of 27 stars", and its requests, numbered 1 to 36 through the sets. */
export function requestSets(
  stars: Progress["stars"],
): readonly VisitSet<VisitKey>[] {
  return REQUEST_SETS.map((set) => {
    const visits = REQUESTS.filter((entry) => entry.set === set).map(
      (entry) => ({
        id: keyOf(entry.data),
        number: entry.number,
        stars: starsOf(stars, entry.data),
        open: isVisitOpen(stars, entry),
      }),
    );
    const earned = visits.reduce((all, visit) => all + visit.stars, 0);
    return {
      name: set.name,
      note: `${String(earned)} of ${String(visits.length * MOST_STARS)} stars`,
      visitWord: REQUEST_WORD,
      visits,
    };
  });
}
