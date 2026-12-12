#!/usr/bin/env node
/**
 * Plays every level across 40 deals with the casual and careful players,
 * prints the difficulty report table, and flags any level whose file keeps
 * other moves, stars or deals than its games set.
 *
 *   yarn report:levels [--set <id>]
 *
 * Levels run on a worker-thread pool via `@fz/dev/certify`'s
 * `solveOnThreads()`, each thread loading `REPORT_API`
 * (`src/testing/report_api.ts`) once through Vite and playing levels handed
 * to it in turn. Figure calculation lives in `report_levels_figures.mjs` and
 * Markdown formatting in `report_levels_format.mjs`. It waits its turn in
 * the queue `yarn verify:changed` keeps.
 *
 * It exits with 1 where a level's file differs from what its games set,
 * and with 2, saying why, for a command line it can't read, before it
 * plays anything.
 */
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { isMainThread, parentPort, workerData } from "node:worker_threads";
import { solveOnThreads } from "@fz/dev/certify";
import { waitForTurn, withTurn } from "@fz/dev/queue";
import {
  CONSOLE,
  isStop,
  levelsOfSet,
  loadGameExport,
  stopWith,
} from "@fz/dev/script";
import { playedLevel } from "./report_levels_figures.mjs";
import { TABLE_HEAD, differencesOf, rowOf } from "./report_levels_format.mjs";
import { readSetOption } from "./set_option.mjs";

/** @import { MessagePort } from "node:worker_threads" */
/** @import { CertifyJob } from "@fz/dev/certify" */
/** @import { Printer } from "@fz/dev/script" */
/** @import { LevelFigures, ReportApi } from "./report_levels_figures.mjs" */

/**
 * Says what the report loads, how it plays the levels, how it waits its
 * turn and where it prints, each its own unless a spec hands it another.
 *
 * @typedef {object} ReportIo
 * @property {() => Promise<ReportApi>} [load]
 * @property {(levels: readonly number[]) => Promise<readonly LevelFigures[]>} [play]
 *   Plays levels, by their numbers, and returns their figures in their order.
 * @property {(root: string, onWait: (ahead: number) => void) => Promise<() => void>} [queue]
 * @property {() => number} [now] Reads a clock in milliseconds.
 * @property {(line: string) => void} [print]
 * @property {(line: string) => void} [printError]
 */

/**
 * What a thread of the report is started with: the mark that tells it from
 * any other thread.
 *
 * @typedef {object} ReportThread
 * @property {typeof THREAD_MARK} pool
 */

const ROOT = join(import.meta.dirname, "..");

/** The mark of a thread of the report. */
const THREAD_MARK = "fuzz-flux-report";

const USAGE = `Usage: yarn report:levels [options]

Plays every level across 40 deals, prints the difficulty report table, and
flags any level whose file keeps other moves, stars or deals than its games
set.

  --set <id>      Play only the levels of a set
  -h, --help      Show this message`;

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
 * Plays each level on a pool of worker threads via `@fz/dev/certify`'s
 * `solveOnThreads()`, each thread running this script and loading the
 * game's `REPORT_API` once through Vite; returns their figures in the order
 * of `levels`.
 *
 * Once a thread fails, every thread is terminated and the call rejects with
 * what failed.
 *
 * @param {readonly number[]} levels The levels' numbers.
 * @param {number} [threads] How many to play at once.
 * @returns {Promise<LevelFigures[]>}
 */
export async function playOnThreads(levels, threads = availableParallelism()) {
  /** @type {Map<number, LevelFigures>} */
  const byLevel = new Map();
  // `solveOnThreads()` takes a certifier's jobs, each a level on a depth.
  // The report plays no depths, so each job's is 0, which no thread reads.
  /** @type {readonly CertifyJob[]} */
  const jobs = levels.map((level) => ({ level, depth: 0 }));
  /** @type {ReportThread} */
  const data = { pool: THREAD_MARK };
  await solveOnThreads(
    jobs,
    (/** @type {LevelFigures} */ figures) => {
      byLevel.set(figures.number, figures);
    },
    {
      script: new URL(import.meta.url),
      threads,
      workerData: data,
    },
  );
  return levels.map((level) => {
    const figures = byLevel.get(level);
    if (figures === undefined) {
      throw new Error(`Level ${String(level)} came back unplayed.`);
    }
    return figures;
  });
}

/**
 * Serves level-report jobs posted to a worker thread's message port,
 * posting back each level's figures or throwing where playing it fails.
 *
 * @param {MessagePort} port
 * @param {ReportApi} api
 * @returns {void}
 */
export function serveReportJobs(port, api) {
  port.on("message", (/** @type {Pick<CertifyJob, "level">} */ job) => {
    port.postMessage(playedLevel(api, job.level));
  });
}

/**
 * Prints the report a command line asks for, or its usage, and returns the
 * code to exit with: 0, 1 if a level's file differs from what its games
 * set, or 2 for a command line it can't read, played nothing.
 *
 * @param {readonly string[]} args
 * @param {ReportIo} [io]
 * @returns {Promise<number>}
 */
export async function run(
  args,
  {
    load = loadReportApi,
    play = playOnThreads,
    queue = waitForTurn,
    now = Date.now,
    print = CONSOLE.print,
    printError = CONSOLE.printError,
  } = {},
) {
  /** @type {Printer} */
  const printer = { print, printError };
  const request = readSetOption(args, USAGE);
  if (isStop(request)) return stopWith(request, printer);
  const api = await load();
  const levels = levelsOfSet(api.levels, request.set, USAGE);
  if (isStop(levels)) return stopWith(levels, printer);
  const played = await withTurn(
    ROOT,
    () => play(levels.map((level) => level.number)),
    { print, queue, now },
  );
  /** @type {string[]} */
  const differences = [];
  for (const line of TABLE_HEAD) print(line);
  for (const [at, level] of levels.entries()) {
    const figures = played[at];
    if (figures?.number !== level.number) {
      throw new Error(`Level ${String(level.number)} came back unplayed.`);
    }
    print(rowOf(level, figures));
    differences.push(...differencesOf(level, figures));
  }
  if (differences.length === 0) return 0;
  print("");
  for (const line of differences) print(line);
  return 1;
}

/**
 * Returns whether what a thread was started with marks it a thread of the
 * report's.
 *
 * @param {unknown} data
 * @returns {data is ReportThread}
 */
function isReportThread(data) {
  return (
    typeof data === "object" &&
    data !== null &&
    "pool" in data &&
    data.pool === THREAD_MARK
  );
}

// Node marks the script a thread runs as its main module too.
if (!isMainThread && isReportThread(workerData) && parentPort !== null) {
  serveReportJobs(parentPort, await loadReportApi());
} else if (isMainThread && import.meta.main) {
  process.exitCode = await run(process.argv.slice(2));
}
