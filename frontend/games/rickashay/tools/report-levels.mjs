#!/usr/bin/env node
/**
 * Prints the level-report table over the game's levels, played on every
 * depth, and says which fall short of a check.
 *
 *   yarn report:levels [--set <id>] [--seeds <n>]
 *
 * For each level on each depth, on a pool of worker threads that load
 * `REPORT_API` (`src/testing/report_api.ts`) through Vite, it finds the
 * solver's line, plays the careless player's games and the blind player's
 * from the level's own seeds, its number times `@fz/dev/report`'s
 * `SEED_STRIDE` and on, the first of them the games the specs in
 * `src/rules/levels/every_floor/` and `every_check/` play, and measures its
 * sweet spot. It prints a Markdown table laid out as Prettier formats it,
 * with the narrowest sweet spot and the most games cleared blind of each
 * level beside the columns of three figures for fields 11, 16 and 22 deep;
 * then a line for each level that falls short of a check on any depth: no
 * line, under its set's floor, over the blind ceiling, or under the least
 * sweet spot. It plays more games than the specs, so the two can disagree
 * either way; the report is how a level is judged and redrawn, in its set's
 * file in `src/rules/levels/`. It takes every core, so it waits its turn in
 * the queue `yarn verify:changed` keeps.
 *
 * It exits with 1 where a level falls short, and with 2, saying why, for a
 * command line it can't read, before it plays anything.
 */
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, workerData } from "node:worker_threads";
import { solveOnThreads } from "@fz/dev/certify";
import { waitForTurn, withTurn } from "@fz/dev/queue";
import { SEEDS_OPTION, SEED_STRIDE, readSeeds } from "@fz/dev/report";
import {
  CONSOLE,
  isStop,
  levelsOfSet,
  loadGameExport,
  readArgs,
  stopWith,
} from "@fz/dev/script";
import { HEADINGS, rowOf, tableLines } from "./report_levels_format.mjs";

/** @import { MessagePort } from "node:worker_threads" */
/** @import { Pool } from "@fz/dev/certify" */
/** @import { Printer, Stop } from "@fz/dev/script" */
/** @import { DepthFigures, ReportApi, ReportLevel } from "./report_levels_figures.mjs" */

/**
 * A level to play on a depth, by its number, and how many games of each
 * player's from which seed on.
 *
 * @typedef {object} ReportJob
 * @property {number} level
 * @property {number} depth
 * @property {number} firstSeed
 * @property {number} games
 */

/**
 * A job as a thread of the pool hands it back, played.
 *
 * @typedef {ReportJob & { readonly figures: DepthFigures }} PlayedJob
 */

/**
 * What a command line asks the report for: a set's levels, or every one,
 * and how many games of each player's on each depth.
 *
 * @typedef {object} Request
 * @property {string | undefined} set
 * @property {number} games
 */

/**
 * Says what the report loads, how it plays its jobs, how it waits its turn
 * and where it prints, each its own unless a spec hands it another.
 *
 * @typedef {object} ReportIo
 * @property {() => Promise<ReportApi>} [load]
 * @property {(jobs: ReadonlyArray<ReportJob>, done: (played: PlayedJob) => void) => Promise<void>} [play]
 *   Plays jobs, handing each to `done` as it is played, in any order.
 * @property {(root: string, onWait: (ahead: number) => void) => Promise<() => void>} [queue]
 * @property {() => number} [now] Reads a clock in milliseconds.
 * @property {(line: string) => void} [print]
 * @property {(line: string) => void} [printError]
 */

/**
 * What a thread of the report's pool is started with: the mark that tells
 * it from any other thread.
 *
 * @typedef {object} PoolThread
 * @property {typeof POOL_MARK} pool
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The mark of a thread of the report's pool. */
const POOL_MARK = "rickashay-report";

/** How many games of each player's the report plays each level on each depth unless `--seeds` says otherwise. */
export const REPORT_SEEDS = 40;

const USAGE = `Usage: yarn report:levels [options]

Prints the level-report table over the levels, played on every depth, and
says which fall short of a check.

  --set <id>      Play only the levels of a set
  --seeds <n>     Play n games of each player's a level on each depth,
                  from seeds of its own (default: ${String(REPORT_SEEDS)})
  -h, --help      Show this message`;

/**
 * Returns what a command line asks the report for, or, for `--help` or one
 * the report can't read, what to print and the code to exit with.
 *
 * @param {readonly string[]} args
 * @returns {Request | Stop}
 */
function readCommandLine(args) {
  const read = readArgs(args, {
    options: { ...SEEDS_OPTION, set: { type: "string" } },
    usage: USAGE,
  });
  if (isStop(read)) return read;
  const seeds = readSeeds(read.values.seeds, USAGE);
  if (isStop(seeds)) return seeds;
  return { set: read.values.set, games: seeds ?? REPORT_SEEDS };
}

/**
 * Returns what the report plays, `REPORT_API`, loaded through Vite, or
 * throws where the module exports none.
 *
 * @returns {Promise<ReportApi>}
 */
export function loadReportApi() {
  return loadGameExport(ROOT, "src/testing/report_api.ts", "REPORT_API");
}

/**
 * Plays each job posted to a port, as a thread of the pool does, and posts
 * it back with its figures, or throws, naming the level and the depth, where
 * playing it throws.
 *
 * @param {MessagePort} port
 * @param {ReportApi} api
 */
export function serveJobs(port, api) {
  port.on("message", (/** @type {ReportJob} */ job) => {
    /** @type {DepthFigures} */
    let figures;
    try {
      figures = api.figuresOf(job.level, job.depth, job.firstSeed, job.games);
    } catch (error) {
      throw new Error(
        `Playing level ${String(job.level)} on a field ${String(job.depth)} deep failed.`,
        { cause: error },
      );
    }
    /** @type {PlayedJob} */
    const played = { ...job, figures };
    port.postMessage(played);
  });
}

/**
 * Returns the report's pool, which `@fz/dev/certify`'s `solveOnThreads()`
 * deals its jobs to: a thread for each core, each running this script.
 *
 * @returns {Pool}
 */
export function poolOf() {
  /** @type {PoolThread} */
  const thread = { pool: POOL_MARK };
  return {
    script: new URL(import.meta.url),
    threads: availableParallelism(),
    workerData: thread,
  };
}

/**
 * Returns the levels a request plays, in the order played, or, for a set
 * the game doesn't have, what to print and the code to exit with. It throws
 * for a level whose set has no floor.
 *
 * @param {ReportApi} api
 * @param {Request} request
 * @returns {ReadonlyArray<ReportLevel> | Stop}
 */
function levelsOf(api, request) {
  const unfloored = api.levels.find(
    (level) => !Object.hasOwn(api.floors, level.set.id),
  );
  if (unfloored !== undefined) {
    throw new Error(`The set "${unfloored.set.id}" has no floor.`);
  }
  return levelsOfSet(api.levels, request.set, USAGE);
}

/**
 * Prints the report a command line asks for, or its usage, and returns the
 * code to exit with: 0, 1 if a level falls short of a check, or 2 for a
 * command line it can't read, played nothing.
 *
 * @param {readonly string[]} args
 * @param {ReportIo} [io]
 * @returns {Promise<number>}
 */
export async function run(
  args,
  {
    load = loadReportApi,
    play = (jobs, done) => solveOnThreads(jobs, done, poolOf()),
    queue = waitForTurn,
    now = Date.now,
    print = CONSOLE.print,
    printError = CONSOLE.printError,
  } = {},
) {
  /** @type {Printer} */
  const printer = { print, printError };
  const request = readCommandLine(args);
  if (isStop(request)) return stopWith(request, printer);
  const api = await load();
  const levels = levelsOf(api, request);
  if (isStop(levels)) return stopWith(levels, printer);
  const jobs = levels.flatMap((level) =>
    api.depths.map((depth) => ({
      level: level.number,
      depth,
      firstSeed: level.number * SEED_STRIDE,
      games: request.games,
    })),
  );
  /** @type {Map<string, DepthFigures>} */
  const played = new Map();
  await withTurn(
    ROOT,
    () =>
      play(jobs, ({ level, depth, figures }) => {
        played.set(jobKey(level, depth), figures);
      }),
    { print, queue, now },
  );
  const rows = levels.map((level) => {
    /** @type {Map<number, DepthFigures>} */
    const byDepth = new Map();
    for (const depth of api.depths) {
      const figures = played.get(jobKey(level.number, depth));
      if (figures === undefined) {
        throw new Error(
          `Level ${String(level.number)} came back unplayed on a field ${String(depth)} deep.`,
        );
      }
      byDepth.set(depth, figures);
    }
    return rowOf(api, level, byDepth, request.games);
  });
  for (const line of tableLines(
    HEADINGS,
    rows.map(({ cells }) => cells),
  )) {
    print(line);
  }
  const shortfalls = rows.flatMap((row) => row.shortfalls);
  if (shortfalls.length === 0) return 0;
  print("");
  for (const line of shortfalls) print(line);
  return 1;
}

/**
 * Returns the key a level's figures on a depth are kept under.
 *
 * @param {number} level
 * @param {number} depth
 * @returns {string}
 */
function jobKey(level, depth) {
  return `${String(level)}@${String(depth)}`;
}

/**
 * Returns whether what a thread was started with marks it a thread of the
 * report's pool.
 *
 * @param {unknown} data
 * @returns {data is PoolThread}
 */
function isPoolThread(data) {
  return (
    typeof data === "object" &&
    data !== null &&
    "pool" in data &&
    data.pool === POOL_MARK
  );
}

// Node marks the script a thread runs as its main module too.
if (!isMainThread && isPoolThread(workerData) && parentPort !== null) {
  serveJobs(parentPort, await loadReportApi());
} else if (isMainThread && import.meta.main) {
  process.exitCode = await run(process.argv.slice(2));
}
