import { EventEmitter } from "node:events";
import { type Stop, isStop } from "@fz/dev/script";
import {
  type Found,
  type SeedWorker,
  type Task,
  bankFor,
  readCommandLine,
} from "./generate-puzzles.mjs";

/**
 * Stands in for a Node worker thread in `bankFor`, queuing each posted batch
 * so tests can deliver replies in any order.
 */
class FakeSeedWorker extends EventEmitter implements SeedWorker {
  readonly tasks: Task[] = [];

  postMessage(task: Task): void {
    this.tasks.push(task);
  }

  /** Sends back the puzzles made for the `index`-th batch posted to this worker. */
  reply(index: number, puzzles: readonly (string | null)[]): void {
    const task = this.tasks[index];
    if (!task) {
      throw new Error(`No batch at index ${String(index)}.`);
    }
    const found: Found = { first: task.first, puzzles };
    this.emit("message", found);
  }
}

/** Asserts that `readCommandLine` stopped and returns its `Stop` result. */
function expectStop(result: ReturnType<typeof readCommandLine>): Stop {
  if (!isStop(result)) {
    throw new Error("Expected readCommandLine to stop.");
  }
  return result;
}

describe("readCommandLine", () => {
  it.each([
    [1, 1],
    [5, 4],
    [16, 8],
  ])(
    "defaults to 100 puzzles on %d cores with %d workers",
    (cores, workers) => {
      expect(readCommandLine([], cores)).toEqual({ count: 100, workers });
    },
  );

  it("reads explicit count and workers options", () => {
    expect(readCommandLine(["--count", "25", "--workers", "4"])).toEqual({
      count: 25,
      workers: 4,
    });
  });

  it("stops with usage text on --help", () => {
    const stop = expectStop(readCommandLine(["--help"]));

    expect(stop.code).toBe(0);
    expect(stop.message).toContain("src/rules/puzzles/bank/<level>.json");
  });

  it.each(["0", "-1", "2.5", "many"])(
    "rejects invalid --count value %s",
    (bad) => {
      const stop = expectStop(readCommandLine([`--count=${bad}`]));

      expect(stop.code).toBe(2);
      expect(stop.message).toContain(`${bad} isn't a count of puzzles.`);
    },
  );

  it.each(["0", "-2", "1.5", "lots"])(
    "rejects invalid --workers value %s",
    (bad) => {
      const stop = expectStop(readCommandLine([`--workers=${bad}`]));

      expect(stop.code).toBe(2);
      expect(stop.message).toContain(`${bad} isn't a count of workers.`);
    },
  );

  it("rejects unknown options", () => {
    const stop = expectStop(readCommandLine(["--unknown"]));

    expect(stop.code).toBe(2);
  });
});

describe("bankFor", () => {
  it("keeps puzzles in seed order when a later worker finishes first", async () => {
    const first = new FakeSeedWorker();
    const second = new FakeSeedWorker();
    const collecting = bankFor([first, second], "hard", 3);

    // Worker 2 finishes seeds 5..8 before worker 1 finishes seeds 1..4, so it
    // is given a follow-up batch (seeds 9..12) whose reply settles the run.
    second.reply(0, ["p5", null, "p7", "p8"]);
    first.reply(0, [null, "p2", null, "p4"]);
    second.reply(1, ["p9", null, null, null]);

    await expect(collecting).resolves.toEqual({
      puzzles: ["p2", "p4", "p5"],
      tries: 5,
    });
  });

  it("requests further batches until the requested count is reached", async () => {
    const worker = new FakeSeedWorker();
    const collecting = bankFor([worker], "medium", 2);

    worker.reply(0, [null, null, "p3", null]);
    worker.reply(1, ["p5", "p6", null, null]);

    await expect(collecting).resolves.toEqual({
      puzzles: ["p3", "p5"],
      tries: 5,
    });
    expect(worker.tasks).toEqual([
      { level: "medium", first: 1, count: 4 },
      { level: "medium", first: 5, count: 4 },
    ]);
  });

  it("waits for busy workers before resolving and clears listeners", async () => {
    const first = new FakeSeedWorker();
    const second = new FakeSeedWorker();
    let settled = false;
    const collecting = bankFor([first, second], "easy", 2).then((result) => {
      settled = true;
      return result;
    });

    first.reply(0, ["p1", "p2", null, null]);
    await Promise.resolve();
    const settledBeforeSecond = settled;
    second.reply(0, ["p5", "p6", "p7", "p8"]);
    const result = await collecting;

    expect(settledBeforeSecond).toBe(false);
    expect(result).toEqual({ puzzles: ["p1", "p2"], tries: 2 });
    expect([
      first.listenerCount("message"),
      first.listenerCount("error"),
      second.listenerCount("message"),
      second.listenerCount("error"),
    ]).toEqual([0, 0, 0, 0]);
  });

  it("rejects on worker error and stops dispatching to sibling workers", async () => {
    const first = new FakeSeedWorker();
    const second = new FakeSeedWorker();
    const collecting = bankFor([first, second], "expert", 2);

    first.emit("error", new Error("worker crashed"));
    second.reply(0, [null, null, null, null]);
    second.emit("error", new Error("second failure during teardown"));

    await expect(collecting).rejects.toThrow("worker crashed");
    expect(second.tasks).toHaveLength(1);
    expect(first.listenerCount("message")).toBe(0);
    expect(second.listenerCount("message")).toBe(0);
  });
});
