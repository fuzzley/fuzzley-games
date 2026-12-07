// Command-line parsing, job selection, progress printing and end-to-end
// orchestration for a wall game's `yarn certify:levels`.

import { waitForTurn, waitedWords, waitingWords } from "../queue.ts";
import {
  CONSOLE,
  type Printer,
  type Stop,
  isStop,
  levelsOfSet,
  misread,
  readArgs,
  stopWith,
} from "../script.ts";
import { defaultCertifyArtifacts, workspaceFiles } from "./artifacts.ts";
import { AND_LIST, levelLine } from "./format.ts";
import { loadCertifyApi, poolOf, solveOnThreads } from "./pool.ts";
import type {
  Certificates,
  Certified,
  CertifyApi,
  CertifyArtifacts,
  CertifyFiles,
  CertifyGame,
  CertifyIo,
  CertifyJob,
  CertifyRequest,
  CertifyTarget,
  Solver,
} from "./types.ts";

const USAGE = `Usage: yarn certify:levels [options]

Finds a line that clears every level on every depth, and writes them as the
levels' certificates, with each level's par.

  --set <id>      Certify only the levels of a set
  --level <id>    Certify only a level, by its id or its number
  --depth <n>     Certify only on a field n rows deep, given once for
                  each depth
  -h, --help      Show this message`;

/**
 * Returns what a command line asks to certify, or, for `--help` or one the
 * script can't read, what to print and the code to exit with.
 */
export function readCommandLine(
  args: readonly string[],
): CertifyRequest | Stop {
  const read = readArgs(args, {
    options: {
      set: { type: "string" },
      level: { type: "string" },
      depth: { type: "string", multiple: true },
    },
    usage: USAGE,
  });
  if (isStop(read)) return read;
  const { set, level, depth } = read.values;
  return { set, level, depths: depth };
}

/**
 * Returns the levels to certify on the depths to certify them on, one job a
 * level and depth, in the order played and shallowest first, or, for a set,
 * a level or a depth the game doesn't have, what to print and the code to
 * exit with.
 */
export function jobsOf(
  api: CertifyApi,
  request: CertifyRequest,
): CertifyJob[] | Stop {
  const inSet = levelsOfSet(api.levels, request.set, USAGE);
  if (isStop(inSet)) return inSet;
  const { level } = request;
  const chosen = api.levels.find(
    (entry) => entry.data.id === level || String(entry.number) === level,
  );
  if (level !== undefined && chosen === undefined) {
    return misread(
      `--level takes a level's id or its number, from 1 to ${String(api.levels.length)}, not ${quoted(level)}.`,
      USAGE,
    );
  }
  if (
    chosen !== undefined &&
    request.set !== undefined &&
    chosen.set.id !== request.set
  ) {
    return misread(
      `Level ${quoted(chosen.data.id)} is in the set ${quoted(chosen.set.id)}, not ${quoted(request.set)}.`,
      USAGE,
    );
  }
  const depths =
    request.depths === undefined
      ? api.depths
      : readDepths(request.depths, api.depths, USAGE);
  if (isStop(depths)) return depths;
  return inSet
    .filter((entry) => chosen === undefined || entry === chosen)
    .flatMap((entry) =>
      depths.map((depth) => ({ level: entry.number, depth })),
    );
}

/**
 * Returns the depths `--depth` names, of a game's depths, shallowest first
 * and each once, or, for one no field has, what to print and the code to
 * exit with.
 */
export function readDepths(
  asked: readonly string[],
  depths: readonly number[],
  usage: string,
): readonly number[] | Stop {
  const rows = asked.map(Number);
  for (const [index, depth] of asked.entries()) {
    if (!depths.includes(rows[index] ?? Number.NaN)) {
      return misread(
        `--depth takes a whole number from ${String(depths[0])} to ${String(depths.at(-1))}, not ${quoted(depth)}.`,
        usage,
      );
    }
  }
  return depths.filter((depth) => rows.includes(depth));
}

/** Returns a word in double quotes, as a message quotes what was given. */
function quoted(word: string): string {
  return `"${word}"`;
}

/**
 * Certifies every job, printing each level's line once it and every level
 * before it are certified, and returns them.
 */
export async function certify(
  api: CertifyApi,
  jobs: readonly CertifyJob[],
  solve: Solver,
  print: (line: string) => void,
): Promise<Certified[]> {
  const levels = api.levels.filter((entry) =>
    jobs.some((job) => job.level === entry.number),
  );
  const nameWidth = Math.max(...levels.map((entry) => entry.data.name.length));
  const byLevel = new Map<number, Certified[]>(
    levels.map((entry) => [entry.number, []]),
  );
  const depthCount = jobs.length / levels.length;
  let printed = 0;
  await solve(jobs, (certified) => {
    byLevel.get(certified.level)?.push(certified);
    for (const entry of levels.slice(printed)) {
      const done = byLevel.get(entry.number) ?? [];
      if (done.length < depthCount) break;
      print(levelLine(entry, done, nameWidth));
      printed++;
    }
  });
  return [...byLevel.values()].flat();
}

/** Reads artifacts before queueing, solves and writes inside the queue, and returns the results. */
async function runWithArtifacts<Kept>(
  api: CertifyApi,
  jobs: readonly CertifyJob[],
  game: CertifyTarget,
  artifacts: CertifyArtifacts<Kept>,
  files: CertifyFiles,
  solve: Solver,
  queue: NonNullable<CertifyIo["queue"]>,
  now: () => number,
  print: (line: string) => void,
): Promise<{ certified: Certified[]; written: readonly string[] }> {
  const kept = await artifacts.read(api, files);
  const joined = now();
  const heard: number[] = [];
  const leave = await queue(game.root, (ahead) => {
    heard.push(ahead);
    print(waitingWords(ahead));
  });
  try {
    if (heard.length > 0) print(waitedWords(now() - joined));
    const certified = await certify(api, jobs, solve, print);
    const written = await artifacts.write(api, certified, kept, files);
    return { certified, written };
  } finally {
    leave();
  }
}

/**
 * Certifies a game's levels as a command line asks, or prints its usage,
 * and returns the code to exit with: 0, 1 if a level has no line on a
 * depth, or 2 for a command line it can't read, certifying nothing.
 *
 * It reads the existing artifacts before waiting its turn in the queue, so
 * a corrupt file fails it at once, and leaves the queue once it has written
 * them. Pass `io.artifacts` to plug in custom per-set readers and writers.
 */
export function certifyLevels(
  args: readonly string[],
  game: CertifyGame,
  io?: CertifyIo,
): Promise<number>;

/**
 * Certifies a game's levels using custom {@link CertifyArtifacts}, without
 * requiring default `certificates` or `par` paths on `game`.
 */
export function certifyLevels<Kept>(
  args: readonly string[],
  game: CertifyTarget,
  io: CertifyIo<Kept> & { readonly artifacts: CertifyArtifacts<Kept> },
): Promise<number>;

export async function certifyLevels<Kept = ReadonlyMap<string, Certificates>>(
  args: readonly string[],
  game: CertifyGame | CertifyTarget,
  {
    load = () => loadCertifyApi(game),
    solve = (jobs, done) => solveOnThreads(jobs, done, poolOf(game)),
    files = workspaceFiles(game.root),
    artifacts,
    queue = waitForTurn,
    now = Date.now,
    print = CONSOLE.print,
    printError = CONSOLE.printError,
  }: CertifyIo<Kept> = {},
): Promise<number> {
  const printer: Printer = { print, printError };
  const request = readCommandLine(args);
  if (isStop(request)) return stopWith(request, printer);
  const api = await load();
  const jobs = jobsOf(api, request);
  if (isStop(jobs)) return stopWith(jobs, printer);
  const { certified, written } =
    artifacts !== undefined
      ? await runWithArtifacts(
          api,
          jobs,
          game,
          artifacts,
          files,
          solve,
          queue,
          now,
          print,
        )
      : await runWithArtifacts(
          api,
          jobs,
          game,
          // Overload 1 requires `CertifyGame` whenever `artifacts` is omitted.
          defaultCertifyArtifacts(game as CertifyGame),
          files,
          solve,
          queue,
          now,
          print,
        );
  const found = certified.filter((job) => job.solved !== null).length;
  print("");
  print(
    written.length > 0
      ? `Wrote ${AND_LIST.format(written)}.`
      : "Wrote no files.",
  );
  if (found === certified.length) return 0;
  print(
    `The solver found ${String(found)} of ${String(certified.length)} lines: redraw the levels it found "no line" for.`,
  );
  return 1;
}
