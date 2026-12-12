import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MessageChannel } from "node:worker_threads";
import { recordingPrinter } from "../script.ts";
import { certifyLevels } from "./cli.ts";
import { certificatesText } from "./format.ts";
import { serveJobs, solveOnThreads } from "./pool.ts";
import type {
  Certified,
  CertifyApi,
  CertifyGame,
  CertifyLevel,
  CertifySearch,
  SolvedLine,
} from "./types.ts";

/** Folders made for a spec, removed after it. */
const made: string[] = [];

afterEach(async () => {
  await Promise.all(
    made
      .splice(0)
      .map((folder) =>
        rm(folder, { recursive: true, force: true, maxRetries: 10 }),
      ),
  );
});

/** Returns a folder of a spec's own. */
async function freshFolder(): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "fz-certify-pool-"));
  made.push(folder);
  return folder;
}

const GREEDY: CertifySearch = { aimStep: 4, beam: 1 };

const MADE_UP: readonly CertifyLevel[] = [
  { number: 1, set: { id: "first" }, data: { id: "bricks", name: "Bricks" } },
  {
    number: 2,
    set: { id: "first" },
    data: { id: "all-steel", name: "All the steel" },
  },
];

function lineFor(level: number, depth: number): SolvedLine {
  return {
    line: Array.from({ length: level + depth - 11 }, (_, shot) => shot),
    search: GREEDY,
  };
}

const API: CertifyApi = {
  levels: MADE_UP,
  depths: [11, 12],
  solve: lineFor,
  parFrom: (rounds) => rounds + 1,
};

describe("solveOnThreads", () => {
  /**
   * A thread that certifies a job with no line, naming the thread, but
   * throws for level 13 and stops for level 14, as a thread of the pool
   * takes jobs.
   */
  const THREAD = new URL(
    `data:text/javascript,${encodeURIComponent(`
      import { parentPort, threadId } from "node:worker_threads";
      parentPort.on("message", (job) => {
        if (job.level === 13) throw new Error("Level 13 is cursed.");
        if (job.level === 14) process.exit(3);
        parentPort.postMessage({ ...job, solved: null, thread: threadId });
      });
    `)}`,
  );

  /** Returns jobs on a field 11 deep of the levels given. */
  function jobsAt(...levels: number[]): { level: number; depth: number }[] {
    return levels.map((level) => ({ level, depth: 11 }));
  }

  it("shares the jobs among its threads, handing on each once", async () => {
    const certified: Certified[] = [];

    await solveOnThreads(
      jobsAt(1, 2, 3, 4, 5),
      (each) => certified.push(each),
      { script: THREAD, threads: 2, workerData: null },
    );

    expect(certified.map(({ level }) => level).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("hands on a job that names a level alone, as a script's own pool takes", async () => {
    const answered: unknown[] = [];

    // The job's type is what this case holds: `yarn typecheck` fails it where
    // the pool takes only jobs that name a depth too.
    await solveOnThreads(
      [{ level: 3 }],
      (each: unknown) => answered.push(each),
      { script: THREAD, threads: 1, workerData: null },
    );

    expect(answered).toMatchObject([{ level: 3, solved: null }]);
  });

  it("starts as many threads as the pool has, each taking jobs", async () => {
    const threads = new Set<unknown>();

    await solveOnThreads(
      jobsAt(1, 2, 3, 4, 5),
      (each) => threads.add((each as Certified & { thread: unknown }).thread),
      { script: THREAD, threads: 2, workerData: null },
    );

    expect(threads.size).toBe(2);
  });

  it.each([
    [13, "Level 13 is cursed."],
    [14, "A thread of the pool stopped with 3."],
  ])(
    "rejects with what failed once a thread fails on level %i",
    async (level, failed) => {
      const solving = solveOnThreads(jobsAt(1, level, 2), () => undefined, {
        script: THREAD,
        threads: 2,
        workerData: null,
      });

      await expect(solving).rejects.toThrow(failed);
    },
  );
});

describe("serveJobs", () => {
  it("posts back each job posted to it, with the line the solver finds", async () => {
    const { port1, port2 } = new MessageChannel();
    serveJobs(port1, API);
    const answered = new Promise((resolve) => {
      port2.once("message", resolve);
    });

    port2.postMessage({ level: 2, depth: 12 });

    await expect(answered).resolves.toEqual({
      level: 2,
      depth: 12,
      solved: lineFor(2, 12),
    });
    port1.close();
  });
});

describe("a game certified on the pool's threads", () => {
  /**
   * Returns a made-up game in a folder of its own: its API, which the
   * script and each thread load through Vite, solving each level as
   * {@link lineFor} does, but throwing for a level numbered `cursed`.
   */
  async function gameOnDisk(cursed: number): Promise<CertifyGame> {
    const root = await freshFolder();
    await mkdir(join(root, "certificates"));
    await writeFile(
      join(root, "certify_api.ts"),
      `export const CERTIFY_API = {
        levels: ${JSON.stringify(MADE_UP)},
        depths: [11, 12],
        solve: (level: number, depth: number) => {
          if (level === ${String(cursed)}) throw new Error("Cursed.");
          return {
            line: Array.from({ length: level + depth - 11 }, (_, shot) => shot),
            search: ${JSON.stringify(GREEDY)},
          };
        },
        parFrom: (rounds: number) => rounds + 1,
      };`,
    );
    return {
      root,
      api: "certify_api.ts",
      certificates: "certificates",
      par: "par.json",
    };
  }

  const instantQueue = (): Promise<() => void> =>
    Promise.resolve(() => undefined);

  it("writes the lines its threads find to the game's files", async () => {
    const game = await gameOnDisk(0);

    const code = await certifyLevels(["--depth", "12"], game, {
      queue: instantQueue,
      ...recordingPrinter(),
    });

    expect({
      code,
      first: await readFile(join(game.root, "certificates/first.json"), "utf8"),
    }).toEqual({
      code: 0,
      first: certificatesText({
        "all-steel": { "12": [0, 1, 2] },
        bricks: { "12": [0, 1] },
      }),
    });
  }, 30_000);

  it("names the module that exports no CERTIFY_API", async () => {
    const game = await gameOnDisk(0);
    await writeFile(join(game.root, game.api), "export const OTHER_API = {};");

    const certifying = certifyLevels([], game, {
      queue: instantQueue,
      ...recordingPrinter(),
    });

    await expect(certifying).rejects.toThrow(
      "certify_api.ts exports no CERTIFY_API.",
    );
  }, 30_000);

  it("names the level and the depth a thread failed on", async () => {
    const game = await gameOnDisk(2);

    const certifying = certifyLevels(["--level", "2", "--depth", "12"], game, {
      queue: instantQueue,
      ...recordingPrinter(),
    });

    await expect(certifying).rejects.toThrow(
      "Solving level 2 on a field 12 deep failed.",
    );
  }, 30_000);
});
