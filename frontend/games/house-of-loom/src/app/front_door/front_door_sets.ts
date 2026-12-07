// What the front door's card lists: each set of requests as a row, then the
// house guests, each its name, the stars it has given of the most it can,
// and each visit's number, its stars and whether it may be begun.

import type { Progress } from "../../rules/game/game";
import { MOST_STARS, type Stars } from "../../rules/judge/judged";
import { GUESTS } from "../../rules/visits/guests";
import { requestsIn } from "../../rules/visits/requests";
import { REQUEST_SETS } from "../../rules/visits/data/sets";
import { type Visit, type VisitKey, keyOf } from "../../rules/visits/visit";
import {
  type VisitEntry,
  isVisitOpen,
  starsOf,
} from "../../rules/visits/visits";
import { visitWord } from "../../view/words/visit_words";

/** Describes a visit as the front door's card offers it: its key, its number, its stars, and whether it may be chosen. */
export interface VisitTile {
  readonly id: VisitKey;
  /** Its number as the game numbers its visits, 1 to 36 across request sets and 1 to 6 for guests. */
  readonly number: number;
  /** The most stars it has given. */
  readonly stars: Stars;
  /** Whether it may be chosen. */
  readonly open: boolean;
}

/** Describes a set of visits as the front door's card lists it: its name, the note after it, the word for one of its visits, and its visits, in order. */
export interface VisitSet {
  readonly name: string;
  /** What is said after its name, such as "23 of 27 stars". */
  readonly note: string;
  /** The word for one of its visits ("Request" or "Guest"), read before its number. */
  readonly visitWord: string;
  readonly visits: readonly VisitTile[];
}

/** The name of the guests' row, under the sets of requests. */
const GUESTS_NAME = "House guests";

/** Returns a row of visits of a kind as the card lists it, by its name, for the stars each has given. */
function setOf(
  name: string,
  kind: Visit["kind"],
  entries: readonly VisitEntry[],
  stars: Progress["stars"],
): VisitSet {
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
    visitWord: visitWord(kind),
    visits,
  };
}

/** Returns each set of requests as the front door's card lists it, for the stars each request has given: "Opening day", "23 of 27 stars", and its requests, numbered 1 to 36 through the sets. */
export function requestSets(stars: Progress["stars"]): readonly VisitSet[] {
  return REQUEST_SETS.map((set) =>
    setOf(set.name, "request", requestsIn(set), stars),
  );
}

/** Returns the guests as the front door's card lists them, under the requests, for the stars each guest has given: "House guests", "5 of 18 stars", and the guests, numbered 1 to 6, each opening once the one before has a star. */
export function guestSet(stars: Progress["stars"]): VisitSet {
  return setOf(GUESTS_NAME, "guest", GUESTS, stars);
}
