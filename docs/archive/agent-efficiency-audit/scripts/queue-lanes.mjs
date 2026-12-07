#!/usr/bin/env node
/**
 * Runs the tasks `yarn verify:changed` would run for a reach it is told,
 * under a budget it is told, and writes when each task started and how long
 * it ran: what stage 1's timings of December 6 were taken with.
 *
 * It changes no file to make a reach, so two checkouts of one commit can
 * each run a different game's. Run it under Yarn, from a checkout's
 * `frontend/`, so its tasks find `yarn`:
 *
 *   yarn node ../docs/agent-efficiency-audit/scripts/queue-lanes.mjs --names fuzz-flux --out ff.json
 *   yarn node … --names all
 *   yarn node … --names none                 the root's scripts alone
 *   yarn node … --hold-queue                 holds the machine's queue until `kill <its pid>`, or `--time-limit`
 *   yarn node … --names fuzz-flux --times <another checkout's node_modules/.cache/fz-verify/times.json>
 *   yarn node … --no-queue --cores 12 --mem 8.7 --chromes 1 --names asteroid-breaker
 *
 * Two runs side by side take a `--hold-queue` in a third shell first, so no
 * other run joins them, and `--no-queue` each. Every run stops its tasks
 * once the machine has less than `--guard-gb` free, or after `--time-limit`
 * seconds: on November 21 four runs with no guard took the machine down.
 * Sample `/proc/meminfo` and `/proc/stat` beside it for what the machine had
 * left.
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: given } = parseArgs({
  options: {
    names: { type: "string", default: "none" },
    cores: { type: "string", default: "24" },
    mem: { type: "string", default: "auto" },
    chromes: { type: "string", default: "2" },
    out: { type: "string" },
    times: { type: "string" },
    "no-queue": { type: "boolean", default: false },
    "hold-queue": { type: "boolean", default: false },
    "guard-gb": { type: "string", default: "2" },
    "time-limit": { type: "string", default: "600" },
  },
});

/** The frontend's folder of the checkout the script runs in. */
const ROOT = process.cwd();
const { tasksOf, runTasks } = await import(join(ROOT, "lib/dev/src/verify.ts"));
const { declaredWorkspaces, compileCached } = await import(
  join(ROOT, "lib/dev/src/workspaces.ts")
);
const { queueFolder, waitInQueue } = await import(
  join(ROOT, "lib/dev/src/queue.ts")
);

/**
 * Returns how much memory the machine has free, in GB.
 *
 * @returns {number}
 */
function freeGb() {
  const read = /MemAvailable:\s+(\d+)/.exec(
    readFileSync("/proc/meminfo", "utf8"),
  );
  return Number(read?.[1] ?? 0) / 1e6;
}

/** The tasks' processes still running, each the leader of a group of its own. */
const children = new Set();
let stopped = "";

/**
 * Stops every task, and starts no other, for a reason it keeps.
 *
 * @param {string} why
 * @returns {void}
 */
function stopAll(why) {
  if (stopped !== "") return;
  stopped = why;
  for (const child of children) {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // It ended as the guard looked.
    }
  }
}

/**
 * Runs a command line in a folder, in a process group of its own, and
 * resolves to its exit code and what it printed.
 *
 * @param {string} command
 * @param {string} cwd
 * @param {NodeJS.ProcessEnv} env
 * @returns {Promise<{ code: number; output: string }>}
 */
function run(command, cwd, env) {
  return new Promise((resolve) => {
    if (stopped !== "") {
      resolve({ code: 137, output: stopped });
      return;
    }
    const child = spawn(command, {
      cwd,
      env,
      shell: true,
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    children.add(child);
    const chunks = [];
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.stderr.on("data", (chunk) => chunks.push(chunk));
    child.on("close", (code) => {
      children.delete(child);
      resolve({ code: code ?? 137, output: Buffer.concat(chunks).toString() });
    });
  });
}

const joined = Date.now();
const leave = given["no-queue"]
  ? () => undefined
  : await waitInQueue(await queueFolder(ROOT), {});
const waitedS = (Date.now() - joined) / 1000;

if (given["hold-queue"]) {
  console.log(
    `Holding the queue, after ${waitedS.toFixed(0)} s: kill ${String(process.pid)} lets it go, as do ${given["time-limit"]} s.`,
  );
  await new Promise((resolve) => {
    process.on("SIGTERM", resolve);
    process.on("SIGINT", resolve);
    setTimeout(resolve, Number(given["time-limit"]) * 1000);
  });
  leave();
  process.exit(0);
}

const guard = setInterval(() => {
  const free = freeGb();
  if (free < Number(given["guard-gb"])) {
    stopAll(`the guard: ${free.toFixed(1)} GB free`);
  }
}, 500);
const limit = setTimeout(
  () => stopAll("the time limit"),
  Number(given["time-limit"]) * 1000,
);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => stopAll(signal));
}

const workspaces = declaredWorkspaces(ROOT);
const every = workspaces.map(({ name }) => name);
const asked =
  given.names === "all"
    ? every
    : given.names === "none"
      ? []
      : given.names.split(",");
const unknown = asked.filter((name) => !every.includes(name));
if (unknown.length > 0) {
  leave();
  clearInterval(guard);
  clearTimeout(limit);
  console.error(`No workspace is named ${unknown.join(" or ")}.`);
  process.exit(2);
}
const names = new Set(asked);
const freeAtStartGb = freeGb();
const budget = {
  cores: Number(given.cores),
  memoryGb:
    given.mem === "auto"
      ? // Less the 3 GB `verify.ts` holds back, its `HEADROOM_GB`.
        Math.max(0, Math.floor((freeAtStartGb - 3) * 10) / 10)
      : Number(given.mem),
  chromes: Number(given.chromes),
};
const tasks = tasksOf(workspaces, ROOT, names, { coverage: false, budget });

/**
 * How long each task took when `yarn verify:changed` last passed it, which
 * orders the tasks: this checkout's times, or those of the file `--times`
 * names, so a fresh checkout's run starts its tasks in another's order.
 */
let times = {};
try {
  times = JSON.parse(
    readFileSync(
      given.times ?? join(ROOT, "node_modules/.cache/fz-verify/times.json"),
      "utf8",
    ),
  );
} catch {
  // No run has kept its times there yet, so every task is taken to run as long.
}

const testsEnv = compileCached(process.env, ROOT);
const failures = [];
const started = Date.now();
let outcomes;
try {
  outcomes = await runTasks(
    tasks,
    budget,
    (task) => times[task.name] ?? 10,
    async (task) => {
      const { code, output } = await run(
        task.command,
        task.folder,
        task.keepsCompileCache ? testsEnv : process.env,
      );
      if (code !== 0) {
        failures.push({ name: task.name, code, tail: output.slice(-3000) });
      }
      return code;
    },
  );
} finally {
  leave();
  clearInterval(guard);
  clearTimeout(limit);
}

const wallS = (Date.now() - started) / 1000;
if (given.out !== undefined) {
  const result = {
    names: given.names,
    budget,
    freeAtStartGb,
    waitedS,
    startedAt: started / 1000,
    endedAt: Date.now() / 1000,
    wallS,
    stopped,
    tasks: outcomes.map(({ task, code, startedMs, tookMs }) => ({
      name: task.name,
      cores: task.cores,
      memoryGb: task.memoryGb,
      code,
      startS: Math.round(startedMs / 100) / 10,
      tookS: Math.round(tookMs / 100) / 10,
    })),
    failures,
  };
  writeFileSync(given.out, `${JSON.stringify(result, null, 1)}\n`);
}
console.log(
  `${given.names} on ${String(budget.cores)} cores, ${String(budget.memoryGb)} GB and ${String(budget.chromes)} Chromes: ${wallS.toFixed(0)} s, having waited ${waitedS.toFixed(0)} s, ${String(failures.length)} failed${stopped === "" ? "" : `, stopped by ${stopped}`}.`,
);
for (const { name, code } of failures) {
  console.log(`  Failed: ${name} (${String(code)})`);
}
process.exit(failures.length > 0 ? 1 : 0);
