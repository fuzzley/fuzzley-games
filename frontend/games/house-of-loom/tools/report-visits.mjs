#!/usr/bin/env node
/**
 * Plays every request and guest as the design's sketch's report plays its
 * drafts, and prints the sketch's tables of
 * `docs/archive/fuzz-dress-up/sketch/results.md` row for row: each set's
 * requests, then the guests, each under its heading.
 *
 *   yarn report:visits
 *
 * It loads `REPORT_API` (`src/testing/report_api.ts`) through Vite, which
 * plays each visit by the game's own rules and judge with what a player owns
 * on reaching it: for a request, the search for the fewest changes from the
 * look it arrives in to one that grants all 3 wishes, and 4,000 looks of
 * the random dresser; for a guest, 4,000 rooms of the random decorator and
 * the search for the fewest things. A table is printed as it is played. It
 * plays on one thread, in about 20 s, so it takes no more than a core and
 * joins no queue.
 *
 * It exits with 1 where the search grants a visit's 3 wishes in none of the
 * ways it tries, as the sketch's report does, and with 2, saying why, for a
 * command line it can't read, before it plays anything.
 */
import { join } from "node:path";
import {
  CONSOLE,
  importThroughVite,
  isStop,
  readArgs,
  stopWith,
} from "@fz/dev/script";

/** @import { Printer } from "@fz/dev/script" */

/**
 * A table of the report played: its lines, as `results.md` writes them,
 * how many visits it played, and how many of them the search granted in
 * full.
 *
 * @typedef {object} PlayedTable
 * @property {readonly string[]} lines
 * @property {number} played
 * @property {number} granted
 */

/**
 * A table of the report: its heading, whether it plays requests or guests,
 * and what plays it.
 *
 * @typedef {object} ReportTable
 * @property {string} heading
 * @property {"request" | "guest"} kind
 * @property {() => PlayedTable} play
 */

/**
 * A table of the report played, beside whether it played requests or
 * guests.
 *
 * @typedef {object} TablePlayed
 * @property {ReportTable["kind"]} kind
 * @property {PlayedTable} table
 */

/**
 * How many visits of a kind the report played, and how many of them the
 * search granted in full.
 *
 * @typedef {object} Tally
 * @property {number} played
 * @property {number} granted
 */

/**
 * What the report prints, `REPORT_API`: its tables, each set's requests and
 * then the guests.
 *
 * `tools/report-visits.spec.ts` holds the game's `REPORT_API` to it.
 *
 * @typedef {object} ReportApi
 * @property {readonly ReportTable[]} tables
 */

/**
 * Says what the report loads and where it prints, each its own unless a
 * spec hands it another.
 *
 * @typedef {object} ReportIo
 * @property {() => Promise<ReportApi>} [load]
 * @property {(line: string) => void} [print]
 * @property {(line: string) => void} [printError]
 */

const ROOT = join(import.meta.dirname, "..");

const USAGE = `Usage: yarn report:visits

Plays every request and guest as the design's sketch's report plays them,
and prints the sketch's tables of docs/archive/fuzz-dress-up/sketch/results.md,
row for row.

  -h, --help      Show this message`;

/**
 * Returns what the report prints, `REPORT_API`, loaded through Vite, or
 * throws where the module exports none.
 *
 * @returns {Promise<ReportApi>}
 */
export async function loadReportApi() {
  const module = await importThroughVite(
    join(ROOT, "src/testing/report_api.ts"),
    ROOT,
  );
  const api = module["REPORT_API"];
  if (api === undefined) {
    throw new Error("src/testing/report_api.ts exports no REPORT_API.");
  }
  return /** @type {ReportApi} */ (api);
}

/**
 * Returns how many visits of a kind the tables played, and how many of them
 * the search granted in full.
 *
 * @param {readonly TablePlayed[]} played
 * @param {ReportTable["kind"]} kind
 * @returns {Tally}
 */
function tallyOf(played, kind) {
  const tables = played.filter((each) => each.kind === kind);
  return {
    played: tables.reduce((sum, { table }) => sum + table.played, 0),
    granted: tables.reduce((sum, { table }) => sum + table.granted, 0),
  };
}

/**
 * Returns what the report says once it has played every table, as the
 * sketch's report says it: how many requests and guests it played, and how
 * many of each the search granted in full.
 *
 * @param {readonly TablePlayed[]} played
 * @returns {string}
 */
export function summaryOf(played) {
  const requests = tallyOf(played, "request");
  const guests = tallyOf(played, "guest");
  return (
    `${String(requests.played)} requests played, ${String(requests.granted)} with all 3 wishes granted by the search. ` +
    `${String(guests.played)} guests played, ${String(guests.granted)} of them pleased in full.`
  );
}

/**
 * Prints the report's tables, each under its heading as it is played, then
 * how many visits the search granted in full, or prints the usage; and
 * returns the code to exit with: 0, 1 where the search granted a visit in
 * none of the ways it tried, or 2 for a command line it can't read, having
 * played nothing.
 *
 * @param {readonly string[]} args
 * @param {ReportIo} [io]
 * @returns {Promise<number>}
 */
export async function run(
  args,
  {
    load = loadReportApi,
    print = CONSOLE.print,
    printError = CONSOLE.printError,
  } = {},
) {
  /** @type {Printer} */
  const printer = { print, printError };
  const read = readArgs(args, { options: {}, usage: USAGE });
  if (isStop(read)) return stopWith(read, printer);
  const api = await load();
  /** @type {TablePlayed[]} */
  const played = [];
  for (const { heading, kind, play } of api.tables) {
    const table = play();
    played.push({ kind, table });
    print(`## ${heading}`);
    print("");
    for (const line of table.lines) print(line);
    print("");
  }
  print(summaryOf(played));
  return played.every(({ table }) => table.granted === table.played) ? 0 : 1;
}

if (import.meta.main) {
  process.exitCode = await run(process.argv.slice(2));
}
