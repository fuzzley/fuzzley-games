// What tools/report-visits.mjs prints, which it loads through Vite: the
// design's sketch's tables of sketch/results.md, each set's requests and
// then the guests, row for row, each visit played by the solver with what a
// player owns on reaching it, and laid out as the repository's formatter
// lays out results.md. It is held as the rules are (eslint.config.js), to
// their fence.

import { itemAt } from "@fz/core/records";
import type { Wishes } from "@fz/dress-up/rules/wishes";
import type { VisitWish } from "../rules/judge/wishes";
import { type GuestEntry, GUESTS } from "../rules/visits/guests";
import { type RequestEntry, REQUESTS } from "../rules/visits/requests";
import { REQUEST_SETS } from "../rules/visits/sets";
import type { RequestSet } from "../rules/visits/visit_files";
import {
  type FoundLook,
  type GuestLimits,
  type GuestPlayed,
  RANDOM_TRIES,
  type StarShares,
  fewestChanges,
  playGuest,
  randomDresser,
  roomThingsAt,
  tilesAt,
  wardrobeOf,
} from "./solver";

/** Describes a table of the report: its heading, whether it plays requests or guests, and what plays it. */
export interface ReportTable {
  readonly heading: string;
  readonly kind: "request" | "guest";
  /** Plays the table's visits in their order, and returns the table. */
  readonly play: () => PlayedTable;
}

/** Describes a table played: its lines, as results.md writes them, how many visits it played, and how many of them the search granted in full. */
export interface PlayedTable {
  readonly lines: readonly string[];
  readonly played: number;
  readonly granted: number;
}

/** Holds what `tools/report-visits.mjs` prints: the report's tables, each set's requests and then the guests. */
export interface ReportApi {
  readonly tables: readonly ReportTable[];
}

/** Describes a request played: the look with the fewest changes the search found that grants all 3 wishes, none where it found none, and how often the random dresser earned each star. */
export interface RequestPlayed {
  readonly found: FoundLook | undefined;
  readonly atLeast: StarShares;
}

/** Describes the visits the report plays: the sets of requests, every request numbered through them, and the guests. */
export interface ReportVisits {
  readonly sets: readonly RequestSet[];
  readonly requests: readonly RequestEntry[];
  readonly guests: readonly GuestEntry[];
}

/** Describes how hard the report plays each visit: how many looks the random dresser tries, and how a guest is played. */
export interface ReportLimits {
  readonly looks?: number;
  readonly guests?: GuestLimits;
}

/** The headings of a table of requests, as results.md writes them. */
export const REQUEST_HEAD = [
  "#",
  "Request",
  "Wishes",
  "Changes",
  "1 star",
  "2 stars",
  "3 stars",
  "Gift",
] as const satisfies readonly string[];

/** The headings of the table of guests, as results.md writes them. */
export const GUEST_HEAD = [
  "#",
  "Guest",
  "Wishes",
  "Things",
  "1 star",
  "2 stars",
  "3 stars",
  "Gift",
] as const satisfies readonly string[];

/** The heading of the table of guests. */
export const GUESTS_HEADING = "House guests";

/** What a row says where the search found no way to grant all 3 wishes. */
const NONE_FOUND = "none found";

/** The fewest dashes the formatter rules a column with. */
const LEAST_RULE = 3;

/** Returns a request played as the sketch's report plays it: its search, and its random dresser over so many looks, each with what a player owns on reaching it. */
export function requestPlayed(
  { number, data }: RequestEntry,
  looks = RANDOM_TRIES,
): RequestPlayed {
  const owned = tilesAt(number);
  return {
    found: fewestChanges(data, wardrobeOf(owned)),
    atLeast: randomDresser(data, owned, looks),
  };
}

/** Returns a guest played as the sketch's report plays it, with the room things a player owns on reaching it. */
export function guestPlayed(
  { number, data }: GuestEntry,
  limits: GuestLimits = {},
): GuestPlayed {
  return playGuest(data, roomThingsAt(number), limits);
}

/** Returns a share as the table writes it, in whole times in 100. */
function percent(share: number): string {
  return `${String(Math.round(share * 100))}%`;
}

/** Returns a request's wishes as the table writes them: each wish's words, a secret one's marked so, one after another. */
function wishesWords(wishes: Wishes<VisitWish<unknown>>): string {
  return wishes
    .map((one) => ("secret" in one ? `${one.words} (secret)` : one.words))
    .join("; ");
}

/** Returns a request's row of its set's table, a cell a column, as the sketch's report writes it. */
export function requestRow(
  { number, data }: RequestEntry,
  { found, atLeast }: RequestPlayed,
): readonly string[] {
  const kept =
    data.keeps === undefined ? "" : ` Keeps its ${data.keeps.join(", ")}.`;
  return [
    String(number),
    data.name,
    `${wishesWords(data.wishes)}.${kept}`,
    found === undefined ? NONE_FOUND : String(found.changes),
    ...atLeast.map(percent),
    data.gift.name,
  ];
}

/** Returns a guest's row of the guests' table, a cell a column, as the sketch's report writes it: each wish's words, which the sketch marks secret for none. */
export function guestRow(
  { number, data }: GuestEntry,
  { fewest, atLeast }: GuestPlayed,
): readonly string[] {
  return [
    String(number),
    data.name,
    `${data.wishes.map(({ words }) => words).join("; ")}.`,
    fewest === undefined ? NONE_FOUND : String(fewest.things),
    ...atLeast.map(percent),
    data.gift.name,
  ];
}

/**
 * Returns a table's lines as the repository's formatter lays out a
 * Markdown table: its headings, a rule of dashes under each, and its rows,
 * each cell padded to its column's widest, and a column never narrower
 * than 3.
 */
export function tableLines(
  head: readonly string[],
  rows: readonly (readonly string[])[],
): readonly string[] {
  const widths = head.map((heading, at) =>
    Math.max(
      LEAST_RULE,
      heading.length,
      ...rows.map((row) => itemAt(row, at).length),
    ),
  );
  const line = (cells: readonly string[]): string =>
    `| ${cells.map((cell, at) => cell.padEnd(itemAt(widths, at))).join(" | ")} |`;
  return [
    line(head),
    line(widths.map((width) => "-".repeat(width))),
    ...rows.map(line),
  ];
}

/** Returns a table played from each of its visits' rows and whether the search granted it in full. */
function playedTable(
  head: readonly string[],
  visits: readonly {
    readonly row: readonly string[];
    readonly granted: boolean;
  }[],
): PlayedTable {
  return {
    lines: tableLines(
      head,
      visits.map(({ row }) => row),
    ),
    played: visits.length,
    granted: visits.filter(({ granted }) => granted).length,
  };
}

/** Returns the visits of a set, in their order. */
function requestsOf(
  requests: readonly RequestEntry[],
  set: RequestSet,
): readonly RequestEntry[] {
  return requests.filter((entry) => entry.set === set);
}

/**
 * Returns the report's tables of some visits, each set's requests and then
 * the guests, each visit played as hard as asked, as the sketch's report
 * plays it where nothing is asked.
 */
export function reportApiOf(
  { sets, requests, guests }: ReportVisits,
  { looks = RANDOM_TRIES, guests: guestLimits = {} }: ReportLimits = {},
): ReportApi {
  const requestTables = sets.map((set): ReportTable => ({
    heading: set.name,
    kind: "request",
    play: () =>
      playedTable(
        REQUEST_HEAD,
        requestsOf(requests, set).map((entry) => {
          const played = requestPlayed(entry, looks);
          return {
            row: requestRow(entry, played),
            granted: played.found !== undefined,
          };
        }),
      ),
  }));
  const guestTable: ReportTable = {
    heading: GUESTS_HEADING,
    kind: "guest",
    play: () =>
      playedTable(
        GUEST_HEAD,
        guests.map((entry) => {
          const played = guestPlayed(entry, guestLimits);
          return {
            row: guestRow(entry, played),
            granted: played.fewest !== undefined,
          };
        }),
      ),
  };
  return { tables: [...requestTables, guestTable] };
}

/** What `tools/report-visits.mjs` prints: the sketch's tables of every request and every guest, each played as the sketch's report plays it. */
export const REPORT_API: ReportApi = reportApiOf({
  sets: REQUEST_SETS,
  requests: REQUESTS,
  guests: GUESTS,
});
