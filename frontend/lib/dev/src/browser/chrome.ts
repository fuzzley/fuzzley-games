import { type ChildProcessByStdio, spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Readable } from "node:stream";
import { setTimeout as sleep } from "node:timers/promises";
import { DevToolsConnection, DevToolsLostError } from "./devtools.ts";

export {
  COMMAND_TIMEOUT_MS,
  DevToolsConnection,
  DevToolsLostError,
  type DevToolsSocket,
  type ResultOf,
} from "./devtools.ts";
export {
  Page,
  type PageFunction,
  type PageOptions,
  type Viewport,
  withPage,
} from "./page.ts";

/** Where Chrome is usually installed, on each platform. */
export const CHROME_PATHS: Readonly<
  Partial<Record<NodeJS.Platform, readonly string[]>>
> = {
  win32: [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  ],
  darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
  linux: ["/usr/bin/google-chrome", "/usr/bin/chromium"],
};

/** What {@link findChrome} looks at, which a spec can stand in for. */
export interface ChromeSearch {
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly platform: NodeJS.Platform;
  readonly exists: (path: string) => Promise<boolean>;
}

/** Returns whether a file exists. */
async function exists(path: string): Promise<boolean> {
  return access(path).then(
    () => true,
    () => false,
  );
}

/**
 * Returns the Chrome to run: the one asked for, `CHROME_PATH`, or the first
 * installed in a usual place.
 */
export async function findChrome(
  requested?: string,
  search: ChromeSearch = {
    env: process.env,
    platform: process.platform,
    exists,
  },
): Promise<string> {
  const asked = requested ?? search.env["CHROME_PATH"];
  if (asked) return asked;
  for (const path of CHROME_PATHS[search.platform] ?? []) {
    if (await search.exists(path)) return path;
  }
  throw new Error("Found no Chrome; pass --chrome or set CHROME_PATH.");
}

/**
 * How long Chrome has to start before a script gives up. The first two
 * Chromes on a fresh CI runner, started side by side by the layout check,
 * have both taken more than 15 s.
 */
const LAUNCH_TIMEOUT_MS = 60_000;

/** How long Chrome has to exit once told to stop, before it is killed. */
const STOP_GRACE_MS = 5_000;

/**
 * How long a script waits, once Chrome has stopped, for the last of what it
 * wrote to stderr, which a child of its own may hold open after it exits.
 */
const HEARD_OUT_MS = 1_000;

/** How much of the end of what Chrome writes to stderr an error quotes, in characters. */
const LAST_WORDS_KEPT = 2_000;

/** Resolves to whether a promise settled within a time, rejecting where it rejected. */
async function within(
  ms: number,
  settling: Promise<unknown>,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const ranOut = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => {
      resolve(false);
    }, ms);
  });
  try {
    return await Promise.race([settling.then(() => true), ranOut]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Holds a headless Chrome's process, and the end of what it writes to
 * stderr for an error to quote.
 */
class ChromeProcess {
  readonly process: ChildProcessByStdio<null, null, Readable>;
  private said = "";
  private readonly heardOut: Promise<unknown>;

  constructor(process: ChildProcessByStdio<null, null, Readable>) {
    this.process = process;
    const { stderr } = process;
    stderr.setEncoding("utf8");
    stderr.on("data", (chunk: string) => {
      this.said = (this.said + chunk).slice(-LAST_WORDS_KEPT);
    });
    this.heardOut = new Promise((resolve) => {
      stderr.once("close", resolve);
    });
  }

  /** Returns how it exited, its code or the signal that ended it, or nothing while it runs. */
  exit(): string | undefined {
    const { exitCode, signalCode } = this.process;
    if (exitCode !== null) return String(exitCode);
    return signalCode ?? undefined;
  }

  /**
   * Returns what an error adds of what Chrome last wrote to stderr, all it
   * wrote once it has stopped, or nothing where it wrote nothing.
   */
  lastWords(): string {
    const said = this.said.trim();
    return said === "" ? "" : ` Chrome's last words:\n${said}`;
  }

  /**
   * Tells it to stop, where it runs, kills it where it hasn't exited once
   * `graceMs` has passed, and resolves once it has exited and its stderr is
   * let go of: once it has closed, or a moment has passed, as a child of
   * Chrome's may hold it open, which would keep the script from ending.
   */
  async stop(graceMs: number): Promise<void> {
    if (this.exit() === undefined) {
      const exited = new Promise((resolve) => {
        this.process.once("exit", resolve);
      });
      this.process.kill();
      if (!(await within(graceMs, exited))) {
        this.process.kill("SIGKILL");
        await exited;
      }
    }
    await within(HEARD_OUT_MS, this.heardOut);
    this.process.stderr.destroy();
  }
}

/**
 * Starts a headless Chrome on a profile and returns it with the address of
 * its DevTools endpoint, giving it `timeoutMs` to start, and stopping it,
 * with `graceMs` to exit, where it doesn't.
 */
async function launchChrome(
  chromePath: string,
  profile: string,
  { timeoutMs, graceMs }: { timeoutMs: number; graceMs: number },
): Promise<{ chrome: ChromeProcess; endpoint: string }> {
  const chrome = new ChromeProcess(
    spawn(
      chromePath,
      [
        "--headless=new",
        "--remote-debugging-port=0",
        `--user-data-dir=${profile}`,
        "--no-first-run",
        "--no-default-browser-check",
        "--hide-scrollbars",
        // Draws WebGL in software where there is no GPU, as on CI's runners.
        // Since Chrome 159 it isn't drawn there without this, and Phaser
        // would draw each game with its Canvas renderer instead.
        "--enable-unsafe-swiftshader",
        "about:blank",
      ],
      { stdio: ["ignore", "ignore", "pipe"] },
    ),
  );
  // Rejects where there is no such program to run, rather than leaving its
  // error unheard.
  await once(chrome.process, "spawn");
  // Chrome writes the port it chose, and its endpoint's path, once it listens.
  const portFile = join(profile, "DevToolsActivePort");
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const contents = await readFile(portFile, "utf8").catch(() => "");
    // Checked after the read, so a Chrome returned as started was running
    // once its port was read.
    const exit = chrome.exit();
    if (exit !== undefined) {
      await chrome.stop(graceMs);
      throw new Error(
        `Chrome exited (${exit}) before it started.${chrome.lastWords()}`,
      );
    }
    const [port, path] = contents.split("\n");
    if (port && path) {
      return { chrome, endpoint: `ws://127.0.0.1:${port}${path}` };
    }
    await sleep(100);
  }
  await chrome.stop(graceMs);
  throw new Error(
    `Chrome did not start within ${String(timeoutMs)} ms.${chrome.lastWords()}`,
  );
}

/**
 * Says which Chrome {@link withChrome} runs, what its profile is called and
 * how many pages it may have open at once.
 */
export interface ChromeOptions {
  /** The Chrome to run, as the command line names it, if it does. */
  readonly chrome?: string | undefined;
  /** What the throwaway profile's folder starts with, such as the script's game. */
  readonly name: string;
  /** How many pages `withPage()` may have open in it at once, one unless given. */
  readonly pagesAtOnce?: number;
}

/**
 * Says how {@link withChrome} connects to Chrome, and how long it gives
 * Chrome to start and to stop, each its own unless a spec hands it another.
 */
export interface ChromeIo {
  /** Opens a connection to Chrome's DevTools, `DevToolsConnection.open()`. */
  readonly connect?: (
    url: string,
    pagesAtOnce?: number,
  ) => Promise<DevToolsConnection>;
  /** How long Chrome has to start, in milliseconds. */
  readonly launchTimeoutMs?: number;
  /** How long Chrome has to exit once told to stop, before it is killed, in milliseconds. */
  readonly stopGraceMs?: number;
}

/**
 * Starts a headless Chrome on a throwaway profile, hands a connection to it
 * to `use`, and once `use` settles, stops Chrome, killing it where it
 * doesn't exit when told, and deletes the profile.
 *
 * Where Chrome stops serving `use`, as where it crashes, the error quotes
 * the last of what Chrome wrote to stderr.
 */
export async function withChrome<T>(
  options: ChromeOptions,
  use: (devtools: DevToolsConnection) => Promise<T>,
  {
    connect = (url, pagesAtOnce) => DevToolsConnection.open(url, pagesAtOnce),
    launchTimeoutMs = LAUNCH_TIMEOUT_MS,
    stopGraceMs = STOP_GRACE_MS,
  }: ChromeIo = {},
): Promise<T> {
  const chromePath = await findChrome(options.chrome);
  const profile = await mkdtemp(join(tmpdir(), `${options.name}-capture-`));
  try {
    const { chrome, endpoint } = await launchChrome(chromePath, profile, {
      timeoutMs: launchTimeoutMs,
      graceMs: stopGraceMs,
    });
    try {
      const devtools = await connect(endpoint, options.pagesAtOnce);
      try {
        return await use(devtools);
      } finally {
        devtools.close();
      }
    } catch (error) {
      if (!(error instanceof DevToolsLostError)) throw error;
      // Stopped first, so all it wrote is heard.
      await chrome.stop(stopGraceMs);
      throw new DevToolsLostError(`${error.message}${chrome.lastWords()}`, {
        cause: error,
      });
    } finally {
      await chrome.stop(stopGraceMs);
    }
  } finally {
    await rm(profile, { recursive: true, force: true, maxRetries: 10 });
  }
}
