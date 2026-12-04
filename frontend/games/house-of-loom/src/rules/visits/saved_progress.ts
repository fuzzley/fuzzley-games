// What a game keeps of its visits, read back from storage or a bug report:
// its progress, each visit's most stars and the gift woven since the house
// card was last shown, and the visit in play with the look it arrived in
// and what the player left at home for it.
// Each part it can't trust is dropped: a key of a visit the files no
// longer have, stars that aren't 0 to 3, a gift woven that no visit with
// a star gives, a visit in play the progress doesn't open.

import { isRecord } from "@fz/core/json";
import { isOneOf } from "@fz/core/records";
import { STARS } from "@fz/dress-up/rules/wishes";
import type { Home, InPlay, Progress } from "../game/game";
import { readHouse } from "../house/saved_house";
import { readLook } from "../look/saved_look";
import { type Gift, keyOf } from "./visit";
import { VISITS, isVisitKey, isVisitOpen, starsOf, visitEntry } from "./visits";

/**
 * The version of the progress as storage keeps it, under
 * `house-of-loom-progress`; the shell's reader drops any other.
 *
 * A key added to it later is read as optional, with a default, so the
 * progress kept before it still comes back; only a change to a key it
 * keeps now takes a new version.
 */
export const PROGRESS_VERSION = 1;

/** Returns a game's progress read back as it was kept, each part it can't trust dropped, and none where it isn't a progress's record at all. */
export function readProgress(value: unknown): Progress {
  const stored = isRecord(value) ? value : {};
  const stars = starsIn(stored["stars"]);
  return { stars, woven: wovenIn(stored["woven"], stars) };
}

/**
 * Returns the visit in play read back as it was kept: its key, where it
 * names a visit the game has that the progress read back opens, the look
 * it arrived in, as the visit's file has it where that can't be read, and
 * what the player left at home for it, left out where its look can't be
 * read; or none where no visit can be, as where the progress was kept
 * apart and lost.
 */
export function readInPlay(
  value: unknown,
  stars: Progress["stars"],
): InPlay | undefined {
  if (!isRecord(value)) return undefined;
  const { visit, arrived } = value;
  const entry = isVisitKey(visit) ? visitEntry(visit) : undefined;
  if (entry === undefined || !isVisitOpen(stars, entry)) return undefined;
  const home = readHome(value["home"]);
  return {
    visit: keyOf(entry.data),
    arrived: readLook(arrived) ?? entry.data.arrives,
    ...(home === undefined ? {} : { home }),
  };
}

/** Returns what the player left at home for a visit read back, the house's parts it can't trust dropped as its reader drops them, or none where its look can't be read. */
function readHome(value: unknown): Home | undefined {
  if (!isRecord(value)) return undefined;
  const look = readLook(value["look"]);
  return look === null ? undefined : { look, house: readHouse(value["house"]) };
}

/** Returns each visit's most stars read back, by its key, leaving out a visit the game has no longer and stars that aren't 0 to 3. */
function starsIn(value: unknown): Progress["stars"] {
  const stored = isRecord(value) ? value : {};
  return Object.fromEntries(
    VISITS.flatMap(({ data }) => {
      const key = keyOf(data);
      const stars = stored[key];
      return isOneOf(stars, STARS) ? [[key, stars]] : [];
    }),
  );
}

/** Returns the gift woven read back: the gift, as its visit's file names it now, of a visit with a star, or none where it names no such gift. */
function wovenIn(value: unknown, stars: Progress["stars"]): Gift | undefined {
  if (!isRecord(value)) return undefined;
  const { kind, id } = value;
  return VISITS.find(
    ({ data }) =>
      data.gift.kind === kind &&
      data.gift.id === id &&
      starsOf(stars, data) > 0,
  )?.data.gift;
}
