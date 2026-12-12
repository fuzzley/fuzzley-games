// The pool of worker threads that certifies levels across CPU cores. This
// module is the threads' own script: each thread loads the game's
// `CERTIFY_API` through Vite and solves one level and depth at a time.

import { availableParallelism } from "node:os";
import { join } from "node:path";
import {
  type MessagePort,
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { importThroughVite } from "../script.ts";
import type {
  Certified,
  CertifyApi,
  CertifyJob,
  CertifyTarget,
  Pool,
  SolvedLine,
} from "./types.ts";

/** What a thread of the pool is started with: the mark that tells it from any other thread, and the game whose API it loads. */
interface PoolThread {
  readonly pool: typeof POOL_MARK;
  readonly game: CertifyTarget;
}

/** The mark of a thread of the pool. */
const POOL_MARK = "fz-certify";

/** Returns a game's `CERTIFY_API`, loaded through Vite, or throws, naming its module, where that exports none. */
export async function loadCertifyApi(game: CertifyTarget): Promise<CertifyApi> {
  const module = await importThroughVite<{
    readonly CERTIFY_API?: CertifyApi;
  }>(join(game.root, game.api), game.root);
  if (module.CERTIFY_API === undefined) {
    throw new Error(`${game.api} exports no CERTIFY_API.`);
  }
  return module.CERTIFY_API;
}

/** Returns the pool a game's levels are certified on: a thread for each the machine runs at once, each running this module. */
export function poolOf(game: CertifyTarget): Pool {
  const thread: PoolThread = {
    pool: POOL_MARK,
    game: { root: game.root, api: game.api },
  };
  return {
    script: new URL(import.meta.url),
    threads: availableParallelism(),
    workerData: thread,
  };
}

/**
 * Solves jobs on a pool of worker threads, or fewer threads for fewer jobs,
 * each taking the next job as it finishes one; and hands each to `done` as
 * it is certified, so the order they come in may change from run to run.
 *
 * Once a thread fails, it stops every thread and rejects with what failed.
 *
 * A script whose own pool's threads answer other jobs, each naming a level,
 * hands those in, and `done` is handed whatever its threads post back.
 */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- a thread's message comes untyped, and what it posts is its script's to say.
export async function solveOnThreads<Done = Certified>(
  jobs: readonly Pick<CertifyJob, "level">[],
  done: (certified: Done) => void,
  pool: Pool,
): Promise<void> {
  const queue = [...jobs];
  const threads = Array.from(
    { length: Math.min(pool.threads, queue.length) },
    () => new Worker(pool.script, { workerData: pool.workerData }),
  );
  try {
    await Promise.all(
      threads.map((thread) => solveOnThread(thread, queue, done)),
    );
  } finally {
    await Promise.all(threads.map((thread) => thread.terminate()));
  }
}

/**
 * Has a thread of the pool solve jobs from the queue until none is left,
 * rejecting if it fails or stops before then.
 */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- as solveOnThreads()'s.
function solveOnThread<Done>(
  thread: Worker,
  queue: Pick<CertifyJob, "level">[],
  done: (certified: Done) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let idle = false;
    const next = (): void => {
      const job = queue.shift();
      if (job === undefined) {
        idle = true;
        resolve();
        return;
      }
      thread.postMessage(job);
    };
    thread.on("message", (certified: Done) => {
      done(certified);
      next();
    });
    thread.on("error", reject);
    thread.on("exit", (code) => {
      if (!idle) {
        reject(new Error(`A thread of the pool stopped with ${String(code)}.`));
      }
    });
    next();
  });
}

/**
 * Solves each job posted to a port, as a thread of the pool does, and posts
 * back the line found, or throws, naming the level and the depth, where the
 * solver throws.
 */
export function serveJobs(port: MessagePort, api: CertifyApi): void {
  port.on("message", (job: CertifyJob) => {
    let solved: SolvedLine | null;
    try {
      solved = api.solve(job.level, job.depth);
    } catch (error) {
      throw new Error(
        `Solving level ${String(job.level)} on a field ${String(job.depth)} deep failed.`,
        { cause: error },
      );
    }
    const certified: Certified = { ...job, solved };
    port.postMessage(certified);
  });
}

/** Returns whether what a thread was started with marks it a thread of the pool. */
function isPoolThread(data: unknown): data is PoolThread {
  return (
    typeof data === "object" &&
    data !== null &&
    "pool" in data &&
    data.pool === POOL_MARK
  );
}

if (!isMainThread && isPoolThread(workerData) && parentPort !== null) {
  serveJobs(parentPort, await loadCertifyApi(workerData.game));
}
