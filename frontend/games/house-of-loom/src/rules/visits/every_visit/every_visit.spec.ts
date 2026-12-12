import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import {
  GUESTS_HEADING,
  GUEST_HEAD,
  REQUEST_HEAD,
  guestPlayed,
  guestRow,
  requestPlayed,
  requestRow,
  tableLines,
} from "../../../testing/report_api";
import { roomThingsAt, tilesAt } from "../../../testing/owned_at";
import { SPOT_IDS } from "../../catalog/spots";
import { WORN_SLOTS } from "../../catalog/slots";
import type { WardrobeId } from "../../catalog/wardrobe";
import { judgeLook, judgeRoom } from "../../judge/judge";
import { visitorOf } from "../../judge/look_wishes";
import type { Look } from "../../look/look";
import reportTables from "../golden/report_tables.json";
import { GUESTS } from "../guests";
import { REQUESTS, requestsIn } from "../requests";
import { REQUEST_SETS } from "../data/sets";
import type { Kept } from "../visit";

/** The pinned report tables, keyed by heading. */
const PINNED_TABLES: Readonly<Record<string, readonly string[]>> = reportTables;

/**
 * Returns a play of each visit that plays it once, by its number, and gives
 * the same play to every spec that reads it after: the searches, the random
 * dresser and the decorator take most of `sim`'s time.
 */
function playingOnce<E extends { readonly number: number }, P>(
  play: (entry: E) => P,
): (entry: E) => P {
  const played = new Map<number, P>();
  return (entry) => {
    const kept = played.get(entry.number);
    if (kept !== undefined) return kept;
    const playing = play(entry);
    played.set(entry.number, playing);
    return playing;
  };
}

/** Each request played as the report plays it, once. */
const requestOnce = playingOnce(requestPlayed);

/** Each guest played as the report plays it, once. */
const guestOnce = playingOnce(guestPlayed);

/**
 * Returns what a look shows that a player doesn't own on reaching a
 * request, each as start.json names its tile: its cut, pattern and
 * backdrop, and each thing it wears, each but those of the look the
 * request arrived in, which the player didn't choose.
 */
function unowned(
  look: Look,
  arrived: Look,
  owned: readonly WardrobeId[],
): readonly string[] {
  const shown = [
    ...(look.cut === arrived.cut ? [] : [`cut:${look.cut}`]),
    ...(look.pattern === arrived.pattern ? [] : [`pattern:${look.pattern}`]),
    ...(look.backdrop === arrived.backdrop
      ? []
      : [`backdrop:${look.backdrop}`]),
    ...WORN_SLOTS.flatMap((slot) => {
      const id = look[slot]?.id;
      return id === undefined || id === arrived[slot]?.id ? [] : [id];
    }),
    ...look.clingers
      .map(({ id }) => id)
      .filter((id) => !arrived.clingers.some((clinger) => clinger.id === id)),
  ];
  return shown.filter((tile) => !owned.some((each) => each === tile));
}

/** Returns the parts a request keeps that a look shows otherwise than the look it arrived in: the fur, by its cut, dye, pattern, second dye and charge, or a slot, by its thing and its dye. */
function changedKept(
  look: Look,
  arrived: Look,
  keeps: readonly Kept[],
): readonly Kept[] {
  const partOf = (one: Look, part: Kept): string =>
    JSON.stringify(
      part === "fur"
        ? [one.cut, one.dye, one.pattern, one.second, one.charge]
        : one[part],
    );
  return keeps.filter((part) => partOf(look, part) !== partOf(arrived, part));
}

// Decision 33: no wish asks for a thing the player lacks. The search finds
// a look that grants all 3 wishes of every request, made with only what a
// player owns on reaching it and with what it keeps left as it arrived, and
// a guest room that pleases every guest, with only the room things a player
// owns on reaching it.
describe("every request", { timeout: SIM_TIMEOUT_MS }, () => {
  it.each(REQUESTS)(
    "can be granted in full with what a player owns on reaching request $number, $data.name",
    (entry) => {
      const { arrives, wishes, keeps = [] } = entry.data;

      const { found } = requestOnce(entry);

      expect(
        found && {
          stars: judgeLook(wishes, found.look, visitorOf(entry.data, arrives))
            .stars,
          unowned: unowned(found.look, arrives, tilesAt(entry.number)),
          changedKept: changedKept(found.look, arrives, keeps),
        },
      ).toEqual({ stars: 3, unowned: [], changedKept: [] });
    },
  );
});

describe("every guest", { timeout: SIM_TIMEOUT_MS }, () => {
  it.each(GUESTS)(
    "can be pleased in full with what a player owns on reaching guest $number, $data.name",
    (entry) => {
      const owned = roomThingsAt(entry.number);

      const { fewest } = guestOnce(entry);

      expect(
        fewest && {
          stars: judgeRoom(entry.data.wishes, fewest.decor).stars,
          unowned: SPOT_IDS.flatMap(
            (spot) => fewest.decor[spot]?.id ?? [],
          ).filter((id) => !owned.has(id)),
        },
      ).toEqual({ stars: 3, unowned: [] });
    },
  );
});

// The report's tables, each set's and the guests', made of the report's
// rows and laid out as the report lays them out, from the plays above.
describe("the report's tables", { timeout: SIM_TIMEOUT_MS }, () => {
  it.each(REQUEST_SETS)(
    "match the pinned report table for the set $name, byte for byte",
    (set) => {
      const rows = requestsIn(set).map((entry) =>
        requestRow(entry, requestOnce(entry)),
      );

      expect(tableLines(REQUEST_HEAD, rows)).toEqual(PINNED_TABLES[set.name]);
    },
  );

  it("match the pinned report table for the guests, byte for byte", () => {
    const rows = GUESTS.map((entry) => guestRow(entry, guestOnce(entry)));

    expect(tableLines(GUEST_HEAD, rows)).toEqual(PINNED_TABLES[GUESTS_HEADING]);
  });
});
