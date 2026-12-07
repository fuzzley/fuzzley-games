// A queue kept in a folder, which the runs of a command wait in so that one
// runs at a time, whichever process starts each, and the folders, shared by
// a repository's worktrees, of two such queues: the one where the runs that
// take the whole machine wait, each joining it with `waitForTurn()`, and the
// one of the runs of `yarn verify:changed` that reach no workspace.

import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  closeSync,
  futimesSync,
  mkdirSync,
  openSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import { basename, join } from "node:path";
import { setTimeout as sleepFor } from "node:timers/promises";
import { promisify } from "node:util";

/**
 * Says how `waitInQueue()` and `waitForTurn()` read the time, wait and keep
 * marking their place, and what hears them wait, each their own unless a
 * spec hands them another.
 */
export interface QueueIo {
  /** Reads the time, in milliseconds since 1970. */
  readonly now?: () => number;
  /** Resolves once so many milliseconds have passed. */
  readonly sleep?: (ms: number) => Promise<unknown>;
  /** Calls a function every so many milliseconds, and returns what stops it. */
  readonly every?: (ms: number, run: () => void) => () => void;
  /** Hears how many runs joined before it and haven't left, as it starts to wait and each time that changes. */
  readonly onWait?: (ahead: number) => void;
}

/** How often a run marks its place, in milliseconds. */
export const MARK_MS = 5_000;

/** How long a place may go unmarked before the runs behind it pass it over, in milliseconds. */
export const STALE_MS = 60_000;

/** How often a waiting run looks at the places ahead of it, in milliseconds. */
const LOOK_MS = 1_000;

/** How many digits a place's name gives the time it joined, so names sort by it. */
const TIME_DIGITS = 15;

/**
 * The name of the queue of the runs that take the whole machine, the one
 * `yarn verify:changed` has always waited in, so a worktree on older code
 * still waits in it with the rest.
 */
const MACHINE_QUEUE = "fz-verify-queue";

/** The name of the queue of the runs of `yarn verify:changed` that reach no workspace. */
const ROOT_QUEUE = "fz-verify-root-queue";

/** What the queue of the runs that take the whole machine holds, as a run says while it waits in it. */
const MACHINE_RUNS =
  "verify:changed or another script that takes the whole machine";

/**
 * Returns the folder of the queue that the runs that take the whole machine
 * wait in, such as `yarn verify:changed`'s, in the folder git shares between
 * a repository's worktrees, found from a folder in any of them, so a run in
 * one waits for a run in another. It rejects for a folder in no repository.
 */
export async function queueFolder(folder: string): Promise<string> {
  return join(await sharedFolder(folder), MACHINE_QUEUE);
}

/**
 * Returns the folder of the queue that the runs of `yarn verify:changed`
 * that reach no workspace wait in, beside `queueFolder()`'s and found as it
 * is.
 *
 * Such a run starts the root's scripts alone, a few seconds on about a
 * gigabyte, so it waits for the runs like it and for none that takes the
 * whole machine. Nothing heavier may wait here: one run of this queue goes
 * beside one of the machine's.
 */
export async function rootQueueFolder(folder: string): Promise<string> {
  return join(await sharedFolder(folder), ROOT_QUEUE);
}

/**
 * Waits for a run's turn in the queue the runs that take the whole machine
 * wait in (`queueFolder()`), from a folder of the repository, and returns
 * the function that leaves it.
 */
export async function waitForTurn(
  root: string,
  onWait: (ahead: number) => void,
  io: Omit<QueueIo, "onWait"> = {},
): Promise<() => void> {
  return waitInQueue(await queueFolder(root), { ...io, onWait });
}

/**
 * Returns what a script says while it waits for the runs that joined its
 * queue before it and haven't left: the runs that take the whole machine,
 * unless told what else its queue holds.
 */
export function waitingWords(
  ahead: number,
  holds: string = MACHINE_RUNS,
): string {
  const runs = ahead === 1 ? "1 run" : `${String(ahead)} runs`;
  return `Waiting for ${runs} that started first (${holds}).`;
}

/** Returns what a script says once its turn in a queue comes, having waited so many milliseconds. */
export function waitedWords(waitedMs: number): string {
  return `Waited ${String(Math.round(waitedMs / 1000))} s for its turn.`;
}

/** Says how {@link withTurn} waits in the queue, prints and reads the clock. */
export interface TurnIo {
  /** Prints wait and waited lines, `console.log` by default. */
  readonly print?: (line: string) => void;
  /** Waits for the run's turn in the queue, {@link waitForTurn} by default. */
  readonly queue?: (
    root: string,
    onWait: (ahead: number) => void,
  ) => Promise<() => void>;
  /** Reads a clock in milliseconds, `Date.now` by default. */
  readonly now?: () => number;
  /** What the queue holds, as {@link waitingWords} says it. */
  readonly holds?: string;
}

/**
 * Waits for a run's turn in the queue from `root`, printing how many runs
 * are ahead and how long it waited once its turn comes, runs `work`, and
 * leaves the queue once `work` settles.
 */
export async function withTurn<T>(
  root: string,
  work: () => Promise<T>,
  {
    print = (line) => {
      console.log(line);
    },
    queue = waitForTurn,
    now = Date.now,
    holds,
  }: TurnIo = {},
): Promise<T> {
  const joined = now();
  const heard: number[] = [];
  const leave = await queue(root, (ahead) => {
    heard.push(ahead);
    print(waitingWords(ahead, holds));
  });
  try {
    if (heard.length > 0) print(waitedWords(now() - joined));
    return await work();
  } finally {
    leave();
  }
}

/**
 * Joins a folder's queue, resolves once every run that joined before it has
 * left, and returns the function that leaves it.
 *
 * A run marks its place every few seconds until it leaves, and a place that
 * goes a minute unmarked is passed over and removed, as a run killed where
 * it stood leaves one, but on a look that finds the clock has jumped, as a
 * machine's does when it wakes, until the runs ahead have marked theirs
 * again. Two runs that join within a few milliseconds of each other can each
 * find itself first, and go together.
 */
export async function waitInQueue(
  folder: string,
  { now = Date.now, sleep = sleepFor, every = regularly, onWait }: QueueIo = {},
): Promise<() => void> {
  const joined = String(now()).padStart(TIME_DIGITS, "0");
  const place = join(folder, `${joined}-${randomUUID()}`);
  const mark = (): void => {
    mkdirSync(folder, { recursive: true });
    const file = openSync(place, "a");
    try {
      const seconds = now() / 1000;
      futimesSync(file, seconds, seconds);
    } finally {
      closeSync(file);
    }
  };
  mark();
  const stopMarking = every(MARK_MS, () => {
    try {
      mark();
    } catch {
      // The next mark is seconds away, and a place lasts a minute unmarked.
    }
  });
  const leave = (): void => {
    stopMarking();
    rmSync(place, { force: true });
  };
  try {
    let heard = 0;
    let looked = now();
    for (;;) {
      const at = now();
      const jumped = at - looked > MARK_MS;
      looked = at;
      const ahead = placesAhead(
        folder,
        basename(place),
        jumped ? undefined : at,
      );
      if (ahead === 0) return leave;
      if (ahead !== heard) onWait?.(ahead);
      heard = ahead;
      await sleep(LOOK_MS);
    }
  } catch (error) {
    leave();
    throw error;
  }
}

/**
 * Returns how many places in a folder's queue are ahead of one, by their
 * names, removing those that have gone stale by a time, where given one.
 */
function placesAhead(
  folder: string,
  name: string,
  at: number | undefined,
): number {
  let ahead = 0;
  for (const other of readdirSync(folder)) {
    if (other >= name) continue;
    if (at === undefined) {
      ahead += 1;
      continue;
    }
    const file = join(folder, other);
    // A place removed since the listing reads as stale.
    const marked =
      statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? -Infinity;
    if (at - marked > STALE_MS) rmSync(file, { force: true });
    else ahead += 1;
  }
  return ahead;
}

/**
 * Returns the folder git shares between a repository's worktrees, found
 * from a folder in any of them. It rejects for a folder in no repository.
 */
async function sharedFolder(folder: string): Promise<string> {
  const { stdout } = await promisify(execFile)(
    "git",
    ["rev-parse", "--path-format=absolute", "--git-common-dir"],
    { cwd: folder },
  );
  return stdout.trim();
}

/** Calls a function every so many milliseconds, without keeping the process alive for it, and returns what stops it. */
function regularly(ms: number, run: () => void): () => void {
  const timer = setInterval(run, ms);
  timer.unref();
  return () => {
    clearInterval(timer);
  };
}
