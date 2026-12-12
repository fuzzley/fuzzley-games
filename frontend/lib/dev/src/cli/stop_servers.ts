// Force stops every Vite dev and preview server running from a checkout's
// frontend, along with the launchers that started it and every child it
// spawned (Dart Sass, esbuild), while excluding `vite build` and servers
// from other checkouts.

import { execFileSync } from "node:child_process";
import { readdir, readFile, readlink } from "node:fs/promises";
import { basename, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { CONSOLE, type Printer, isStop, readArgs, stopWith } from "./script.ts";

const USAGE = `Usage: yarn stop [--dry-run]

Force stops every Vite dev server running from this checkout's frontend,
whichever workspace started it.

  -n, --dry-run  List the processes it would stop, and stop none
  -h, --help     Show this message`;

/** How long killed processes have to exit before they are reported. */
const EXIT_TIMEOUT_MS = 2000;

/** How often to check whether killed processes have exited. */
const EXIT_POLL_MS = 50;

/** The most output a process listing may run to. */
const MAX_LISTING_BYTES = 64 * 1024 * 1024;

/**
 * Describes a running process, whose start, `started`, in milliseconds since
 * the epoch, is known only on Windows, and whose working directory, `cwd`,
 * only on Linux.
 */
export interface ProcessInfo {
  readonly pid: number;
  readonly ppid: number;
  readonly name: string;
  readonly cmdline: string;
  readonly started?: number;
  readonly cwd?: string;
}

/** Describes a process chosen to stop, and how deep it nests beneath its launcher. */
export interface TargetProcess extends ProcessInfo {
  readonly depth: number;
}

/**
 * Holds the calls into the system {@link runStopServers} makes, each the live
 * system's unless a spec stands in for it.
 */
export interface StopServersIo extends Partial<Printer> {
  /** Lists the system's running processes. */
  readonly listProcesses?: () => Promise<readonly ProcessInfo[]>;
  /** Force-kills each process ID. */
  readonly killAll?: (pids: readonly number[]) => void;
  /** Waits for killed process IDs to exit and returns any still running. */
  readonly waitForExit?: (pids: readonly number[]) => Promise<number[]>;
  /** This process's own ID, spared along with its ancestors. */
  readonly selfPid?: number;
  /** Terminal width for truncating output lines, `process.stdout.columns` by default. */
  readonly columns?: number;
}

/**
 * Says how long and how often {@link waitForExit} waits for killed processes
 * to exit, and the calls into the system it makes, each the live system's
 * unless a spec stands in for it.
 */
export interface WaitForExitOptions {
  /** Returns whether `pid` is still running. */
  readonly isAlive?: (pid: number) => boolean;
  /** Current timestamp in ms. */
  readonly now?: () => number;
  /** Waits `ms` milliseconds between polls. */
  readonly pause?: (ms: number) => Promise<unknown>;
  /** Maximum wait before returning remaining survivors. */
  readonly timeoutMs?: number;
  /** Interval between alive polls. */
  readonly pollMs?: number;
}

/** Sends a signal to a process, as `process.kill` does. */
export type SignalProcess = (pid: number, signal: number | "SIGKILL") => void;

/** Executes a listing command and returns its UTF-8 stdout. */
export type ExecListing = (file: string, args: readonly string[]) => string;

/**
 * The end of a path to Vite: `node_modules/vite/bin/vite.js` or
 * `node_modules/.bin/vite`, but not Vitest, through the end of its argument.
 */
const VITE_BIN = String.raw`node_modules/(?:vite/[^\s"'^]+|\.bin/vite(?:\.[a-z0-9]+)?)[\^"']*(?=\s|$)`;

/**
 * Matches a command line that runs Vite by a relative path, as
 * `./node_modules/.bin/vite` does, which only the working directory places.
 */
const RELATIVE_VITE = new RegExp(String.raw`(?:^|[\s"'^])(?:\./)?${VITE_BIN}`);

/** Matches Vite's `build` subcommand directly after its entrypoint. */
const BUILD_SUBCOMMAND = /^\s+[\^"']*build[\^"']*(?:\s|$)/;

/** Matches the command lines of the processes that launch a dev server. */
const LAUNCHERS: readonly RegExp[] = [
  // yarn start, npm run dev, yarn workspace solitaire preview, and the like,
  // their words quoted as Windows passes them on ("start", or ^"start^" in
  // cmd /c).
  /\b(?:yarn|npm)\S*\s+(?:[\^"]*workspace[\^"]*\s+\S+\s+)?(?:[\^"]*run[\^"]*\s+)?[\^"]*(?:start|dev(?::all)?|preview)(?=[\^"'\s]|$)/,
  // cmd /c vite or sh -c vite, the shell a package manager runs a script in.
  /\b(?:cmd\.exe\b.*\/c|sh\s+-c)\s+"?vite\b/,
  // The site's script that starts its dev server and every game's.
  /\bdev-all\.mjs\b/,
];

/** Normalizes a path or command line for matching: forward slashes, lower case. */
function normalize(text: string): string {
  return text.replaceAll("\\", "/").toLowerCase();
}

/** Escapes text for use as a literal in a regular expression. */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Returns the executable basename from the first whitespace-separated token. */
function firstTokenBasename(text: string): string {
  const space = text.indexOf(" ");
  return basename(space === -1 ? text : text.slice(0, space));
}

/** Returns whether a working directory lies inside a checkout's frontend root. */
function isInRoot(cwd: string | undefined, normalizedRoot: string): boolean {
  if (cwd === undefined) return false;
  const normalized = normalize(cwd);
  return (
    normalized === normalizedRoot || normalized.startsWith(`${normalizedRoot}/`)
  );
}

/**
 * Returns whether a process is running a Vite server from `root`, by its full
 * path or by a relative one from `root` or one of its workspaces, excluding
 * `vite build`.
 */
export function isDevServer(proc: ProcessInfo, root: string): boolean {
  const normalizedRoot = normalize(root).replace(/\/+$/, "");
  const projectVite = new RegExp(
    String.raw`(?:^|[\s"'^])${escapeRegExp(normalizedRoot)}/${VITE_BIN}`,
  );
  const cmdline = normalize(proc.cmdline);
  const match =
    projectVite.exec(cmdline) ??
    (isInRoot(proc.cwd, normalizedRoot) ? RELATIVE_VITE.exec(cmdline) : null);
  if (!match) return false;
  return !BUILD_SUBCOMMAND.test(cmdline.slice(match.index + match[0].length));
}

/** Returns whether a process is one that launches a dev server. */
export function isLauncher(proc: ProcessInfo): boolean {
  const cmdline = normalize(proc.cmdline);
  return LAUNCHERS.some((launcher) => launcher.test(cmdline));
}

/** Describes a process as PowerShell's `ConvertTo-Json` prints it on Windows. */
interface Win32Process {
  readonly ProcessId: number;
  readonly ParentProcessId: number;
  readonly Name: string | null;
  readonly CommandLine: string | null;
  readonly Started: number | null;
}

/** Parses PowerShell's JSON process listing from `Get-CimInstance Win32_Process`. */
export function parseWindowsProcesses(stdout: string): ProcessInfo[] {
  const parsed = JSON.parse(stdout) as Win32Process | Win32Process[];
  const listed = Array.isArray(parsed) ? parsed : [parsed];
  return listed.map((proc) => ({
    pid: proc.ProcessId,
    ppid: proc.ParentProcessId,
    name: proc.Name ?? "",
    cmdline: proc.CommandLine ?? "",
    ...(proc.Started === null ? {} : { started: proc.Started }),
  }));
}

/**
 * Parses `/proc/<pid>/stat`, `/proc/<pid>/cmdline`, and optional `cwd` into
 * a {@link ProcessInfo}.
 */
export function parseLinuxProc(
  pid: number,
  stat: string,
  cmdline: string,
  cwd?: string,
): ProcessInfo {
  const argv = cmdline.split("\0").filter(Boolean);
  // stat reads "pid (name) state ppid ...", where the name may itself hold
  // spaces or parentheses.
  const nameEnd = stat.lastIndexOf(")");
  const [, ppid] = stat.slice(nameEnd + 2).split(" ");
  const firstArg = argv[0];
  return {
    pid,
    ppid: Number(ppid),
    // stat's name is the main thread's, which Node renames MainThread, so it
    // stands in only for a kernel thread, which has no command line.
    name: firstArg
      ? firstTokenBasename(firstArg)
      : stat.slice(stat.indexOf("(") + 1, nameEnd),
    cmdline: argv.join(" "),
    ...(cwd === undefined ? {} : { cwd }),
  };
}

/** Parses `ps -eo pid=,ppid=,args=` output into {@link ProcessInfo} entries. */
export function parsePsOutput(stdout: string): ProcessInfo[] {
  return stdout.split("\n").flatMap((line) => {
    const match = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(line);
    if (!match) return [];
    const [, pid, ppid, cmdline = ""] = match;
    return [
      {
        pid: Number(pid),
        ppid: Number(ppid),
        name: firstTokenBasename(cmdline),
        cmdline,
      },
    ];
  });
}

/** Runs a process listing command with the shared output size cap. */
function defaultExecListing(file: string, args: readonly string[]): string {
  return execFileSync(file, args, {
    encoding: "utf8",
    maxBuffer: MAX_LISTING_BYTES,
  });
}

/** Lists running processes from a `/proc` directory tree on Linux. */
export async function listLinuxProcesses(
  procRoot = "/proc",
): Promise<ProcessInfo[]> {
  const pids = (await readdir(procRoot)).filter((entry) => /^\d+$/.test(entry));
  const procs = await Promise.all(
    pids.map(async (pid): Promise<ProcessInfo | undefined> => {
      try {
        const dir = join(procRoot, pid);
        const [stat, cmdline, cwd] = await Promise.all([
          readFile(join(dir, "stat"), "utf8"),
          readFile(join(dir, "cmdline"), "utf8"),
          // Another user's process keeps its working directory to itself.
          readlink(join(dir, "cwd")).catch(() => undefined),
        ]);
        return parseLinuxProc(Number(pid), stat, cmdline, cwd);
      } catch {
        return undefined;
      }
    }),
  );
  return procs.filter((proc) => proc !== undefined);
}

/** PowerShell snippet that lists Windows processes with creation timestamps. */
const WINDOWS_LISTING_SCRIPT = `
  [Console]::OutputEncoding = New-Object Text.UTF8Encoding
  $started = @{
    Name = 'Started'
    Expression = { if ($_.CreationDate) { ([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds() } }
  }
  Get-CimInstance Win32_Process |
    Select-Object ProcessId, ParentProcessId, Name, CommandLine, $started |
    ConvertTo-Json -Compress`;

/** Lists running processes for `platform` using the platform's native source. */
export async function listProcesses(
  platform: NodeJS.Platform = process.platform,
  {
    exec = defaultExecListing,
    procRoot = "/proc",
  }: { readonly exec?: ExecListing; readonly procRoot?: string } = {},
): Promise<ProcessInfo[]> {
  if (platform === "win32") {
    return parseWindowsProcesses(
      exec("powershell.exe", [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        WINDOWS_LISTING_SCRIPT,
      ]),
    );
  }
  if (platform === "linux") return listLinuxProcesses(procRoot);
  return parsePsOutput(exec("ps", ["-eo", "pid=,ppid=,args="]));
}

/** Links running processes to their parents and children. */
class ProcessTree {
  private readonly byPid: ReadonlyMap<number, ProcessInfo>;
  private readonly children: ReadonlyMap<
    ProcessInfo | undefined,
    ProcessInfo[]
  >;

  constructor(procs: readonly ProcessInfo[]) {
    this.byPid = new Map(procs.map((proc) => [proc.pid, proc]));
    this.children = Map.groupBy(procs, (proc) => this.parentOf(proc));
  }

  /** Returns the process with an ID. */
  get(pid: number): ProcessInfo | undefined {
    return this.byPid.get(pid);
  }

  /**
   * Returns a process's parent, or undefined once the parent has exited, even
   * if a newer process has been given its ID.
   */
  parentOf(proc: ProcessInfo): ProcessInfo | undefined {
    const parent = this.byPid.get(proc.ppid);
    if (!parent || parent === proc) return undefined;
    const startedLater = (parent.started ?? 0) > (proc.started ?? 0);
    return startedLater ? undefined : parent;
  }

  /** Yields a process's ancestors, nearest first, stopping on any cycle. */
  *ancestorsOf(proc: ProcessInfo): Generator<ProcessInfo> {
    const seen = new Set<ProcessInfo>([proc]);
    for (
      let parent = this.parentOf(proc);
      parent && !seen.has(parent);
      parent = this.parentOf(parent)
    ) {
      seen.add(parent);
      yield parent;
    }
  }

  /**
   * Yields a process and everything under it, parents first, each with its
   * depth below the first, stopping on any cycle.
   */
  *walk(
    proc: ProcessInfo,
    depth = 0,
    seen = new Set<ProcessInfo>(),
  ): Generator<[ProcessInfo, number]> {
    if (seen.has(proc)) return;
    seen.add(proc);
    yield [proc, depth];
    for (const child of this.children.get(proc) ?? []) {
      yield* this.walk(child, depth + 1, seen);
    }
  }
}

/**
 * Returns the processes to stop for `root`, each dev server from its
 * outermost launcher down, parents before their children, and each with its
 * depth in that tree, sparing `selfPid` and its ancestors.
 */
export function findDevServers(
  procs: readonly ProcessInfo[],
  root: string,
  selfPid: number = process.pid,
): TargetProcess[] {
  const tree = new ProcessTree(procs);
  const self = tree.get(selfPid);
  // This script, and whatever started it, are never stopped.
  const spared = new Set(self ? [self, ...tree.ancestorsOf(self)] : []);

  const roots = new Set<ProcessInfo>();
  for (const server of procs.filter((proc) => isDevServer(proc, root))) {
    let launcherRoot = server;
    for (const ancestor of tree.ancestorsOf(server)) {
      if (spared.has(ancestor) || !isLauncher(ancestor)) break;
      launcherRoot = ancestor;
    }
    roots.add(launcherRoot);
  }

  // A process under two roots is kept once, at the depth it was first found.
  const depths = new Map<ProcessInfo, number>();
  for (const launcherRoot of roots) {
    for (const [proc, depth] of tree.walk(launcherRoot)) {
      if (!spared.has(proc) && !depths.has(proc)) depths.set(proc, depth);
    }
  }
  return [...depths].map(([proc, depth]) => ({ ...proc, depth }));
}

/** Sends a signal to a process with `process.kill()`. */
function defaultSignal(pid: number, signal: number | "SIGKILL"): void {
  process.kill(pid, signal);
}

/** Returns whether a process is still running. */
export function isRunning(
  pid: number,
  signal: SignalProcess = defaultSignal,
): boolean {
  try {
    signal(pid, 0);
    return true;
  } catch (error) {
    // EPERM: it is running, but under another user.
    return error instanceof Error && "code" in error && error.code === "EPERM";
  }
}

/** Force-kills processes, skipping any that have already exited. */
export function killAll(
  pids: readonly number[],
  signal: SignalProcess = defaultSignal,
): void {
  for (const pid of pids) {
    try {
      signal(pid, "SIGKILL");
    } catch {
      // Gone already, or not ours to kill, which waitForExit reports.
    }
  }
}

/**
 * Waits for processes to exit, and returns those still running when time runs
 * out.
 */
export async function waitForExit(
  pids: readonly number[],
  {
    isAlive = isRunning,
    now = Date.now,
    pause = sleep,
    timeoutMs = EXIT_TIMEOUT_MS,
    pollMs = EXIT_POLL_MS,
  }: WaitForExitOptions = {},
): Promise<number[]> {
  const deadline = now() + timeoutMs;
  let running = pids.filter((pid) => isAlive(pid));
  while (running.length > 0 && now() < deadline) {
    await pause(pollMs);
    running = running.filter((pid) => isAlive(pid));
  }
  return running;
}

/** Truncates a line to `width` columns when bounded. */
function truncateLine(line: string, width: number): string {
  if (width <= 0) return "";
  return line.length > width ? `${line.slice(0, width - 1)}…` : line;
}

/**
 * Runs `yarn stop` from its command line against `root`, returning 0 on
 * success/help/dry-run, 1 when killed processes survive, or 2 for invalid
 * arguments.
 */
export async function runStopServers(
  args: readonly string[],
  root: string,
  {
    print = CONSOLE.print,
    printError = CONSOLE.printError,
    listProcesses: list = listProcesses,
    killAll: kill = killAll,
    waitForExit: wait = waitForExit,
    selfPid = process.pid,
    columns = process.stdout.isTTY && process.stdout.columns > 0
      ? process.stdout.columns
      : Number.POSITIVE_INFINITY,
  }: StopServersIo = {},
): Promise<number> {
  const printer: Printer = { print, printError };
  const read = readArgs(args, {
    options: { "dry-run": { type: "boolean", short: "n" } },
    usage: USAGE,
  });
  if (isStop(read)) return stopWith(read, printer);

  const targets = findDevServers(await list(), root, selfPid);
  if (targets.length === 0) {
    print("No dev server is running.");
    return 0;
  }

  const dryRun = read.values["dry-run"] ?? false;
  print(
    `${dryRun ? "Would stop" : "Stopping"} ${String(targets.length)} processes:`,
  );
  for (const { pid, name, cmdline, depth } of targets) {
    print(
      truncateLine(
        `${"  ".repeat(depth + 1)}${String(pid)} ${name}  ${cmdline}`,
        columns,
      ),
    );
  }
  if (dryRun) return 0;

  const pids = targets.map((proc) => proc.pid);
  kill(pids);
  const survivors = await wait(pids);
  if (survivors.length > 0) {
    printError(`Could not stop ${survivors.join(", ")}.`);
    return 1;
  }
  print("Stopped.");
  return 0;
}
