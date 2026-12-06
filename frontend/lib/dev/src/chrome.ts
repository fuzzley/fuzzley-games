import { type ChildProcessByStdio, spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Readable } from "node:stream";
import { setTimeout as sleep } from "node:timers/promises";

/** The size a page is drawn at, in CSS pixels, and its pixels to each one. */
export interface Viewport {
  readonly width: number;
  readonly height: number;
  readonly deviceScaleFactor: number;
}

/**
 * A function sent to a page as its source: one the page runs, or a helper
 * one calls by its name.
 */
export type PageFunction = (...args: never) => unknown;

/** Why a function run in a page threw, as DevTools reports it. */
interface ExceptionDetails {
  readonly text: string;
  readonly exception?: { readonly description?: string };
}

/** The results of the DevTools commands the scripts read, by command. */
interface CommandResults {
  "Target.createBrowserContext": { browserContextId: string };
  "Target.createTarget": { targetId: string };
  "Target.attachToTarget": { sessionId: string };
  "Runtime.evaluate": {
    result: { value?: unknown };
    exceptionDetails?: ExceptionDetails;
  };
  "Page.captureScreenshot": { data: string };
}

/** The result of a DevTools command, typed for the ones the scripts read. */
export type ResultOf<M extends string> = M extends keyof CommandResults
  ? CommandResults[M]
  : unknown;

/** What DevTools sends: a reply to a command, or an event. */
interface Message {
  readonly id?: number;
  readonly result?: unknown;
  readonly error?: { readonly message: string };
  readonly method?: string;
  readonly params?: unknown;
  readonly sessionId?: string;
}

/** The part of a `WebSocket` a {@link DevToolsConnection} uses. */
export interface DevToolsSocket {
  send(data: string): void;
  close(): void;
  addEventListener(
    type: "message",
    listener: (event: { readonly data: unknown }) => void,
  ): void;
  addEventListener(type: "close" | "error", listener: () => void): void;
}

/**
 * How long Chrome has to answer a command, or a page to send an event a
 * script waits for, unless the call gives longer: minutes past any answer
 * a busy runner gives, so only a Chrome that has hung runs it out.
 */
export const COMMAND_TIMEOUT_MS = 120_000;

/**
 * Says Chrome stopped serving a script: its DevTools connection closed, as
 * where Chrome crashed, or it gave no answer in time, as where it hung.
 */
export class DevToolsLostError extends Error {
  override readonly name = "DevToolsLostError";
}

/**
 * Returns how many pages a connection opens at once, throwing a RangeError
 * unless it is a whole number from 1.
 */
function checkedPagesAtOnce(pagesAtOnce: number): number {
  if (!Number.isInteger(pagesAtOnce) || pagesAtOnce < 1) {
    throw new RangeError(
      `A connection opens a whole number of pages at once, from 1, not ${pagesAtOnce}.`,
    );
  }
  return pagesAtOnce;
}

/**
 * A connection to Chrome's DevTools protocol, which sends commands to the
 * browser or, given a session, to one page.
 */
export class DevToolsConnection {
  private readonly socket: DevToolsSocket;
  private nextId = 1;
  private readonly pending = new Map<
    number,
    {
      resolve: (result: unknown) => void;
      reject: (error: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();
  private waiters: {
    method: string;
    sessionId: string;
    resolve: (params: unknown) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }[] = [];
  private listeners: {
    method: string;
    sessionId: string;
    listener: (params: unknown) => void;
  }[] = [];
  /** How many pages {@link withPage} may have open on it at once. */
  private readonly pagesAtOnce: number;
  /** How many of them are open. */
  private openPages = 0;
  /** The pages waiting to open, in the order they asked. */
  private readonly waitingPages: {
    readonly open: () => void;
    readonly refuse: (reason: unknown) => void;
  }[] = [];
  /** Why it opens no more pages, once told to stop. */
  private stopped: { readonly reason: unknown } | undefined;
  /** Why it sends nothing more, once its socket has closed. */
  private closed: DevToolsLostError | undefined;
  /**
   * How long Chrome has to answer a command, or a page to send an event a
   * script waits for, unless the call gives longer.
   */
  readonly commandTimeoutMs: number;

  /**
   * Starts listening to a socket, on which {@link withPage} opens at most
   * `pagesAtOnce` pages at once, one unless given, and Chrome has
   * `commandTimeoutMs` to answer, {@link COMMAND_TIMEOUT_MS} unless given.
   */
  constructor(
    socket: DevToolsSocket,
    pagesAtOnce = 1,
    commandTimeoutMs = COMMAND_TIMEOUT_MS,
  ) {
    this.pagesAtOnce = checkedPagesAtOnce(pagesAtOnce);
    this.commandTimeoutMs = commandTimeoutMs;
    this.socket = socket;
    socket.addEventListener("message", (event) => {
      this.receive(JSON.parse(String(event.data)) as Message);
    });
    socket.addEventListener("close", () => {
      this.lose("Chrome closed its DevTools connection.");
    });
    socket.addEventListener("error", () => {
      this.lose("Chrome's DevTools connection failed.");
    });
  }

  /**
   * Opens a connection to the browser at a DevTools WebSocket URL, on which
   * {@link withPage} opens at most `pagesAtOnce` pages at once, one unless
   * given.
   */
  static async open(url: string, pagesAtOnce = 1): Promise<DevToolsConnection> {
    checkedPagesAtOnce(pagesAtOnce);
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });
    return new DevToolsConnection(socket, pagesAtOnce);
  }

  /**
   * Waits till a page may open, fewer being open than the connection allows,
   * in the order the pages asked, and returns the function that says it has
   * closed, which hands its place to the page that has waited longest. It
   * throws once the connection opens no more ({@link stopOpeningPages}).
   */
  async reservePage(): Promise<() => void> {
    if (this.stopped !== undefined) throw this.stopped.reason;
    if (this.openPages < this.pagesAtOnce) {
      this.openPages += 1;
    } else {
      await new Promise<void>((open, refuse) =>
        this.waitingPages.push({ open, refuse }),
      );
    }
    let closed = false;
    return () => {
      if (closed) return;
      closed = true;
      const next = this.waitingPages.shift();
      if (next === undefined) {
        this.openPages -= 1;
      } else {
        next.open();
      }
    };
  }

  /**
   * Opens no more pages: every page waiting its turn, and every one asked
   * for later, is refused with the reason it was first given. The pages open
   * stay open till they close.
   */
  stopOpeningPages(reason: unknown): void {
    this.stopped ??= { reason };
    for (const waiting of this.waitingPages.splice(0)) {
      waiting.refuse(this.stopped.reason);
    }
  }

  /**
   * Sends a command, to the browser or to the page a session names, and
   * returns its result. It throws once Chrome has taken `timeoutMs` without
   * answering, the connection's {@link commandTimeoutMs} unless given, or
   * once the connection closes.
   */
  send<M extends string>(
    method: M,
    params: object = {},
    sessionId?: string,
    timeoutMs = this.commandTimeoutMs,
  ): Promise<ResultOf<M>> {
    if (this.closed !== undefined) return Promise.reject(this.closed);
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(
          new DevToolsLostError(
            `Chrome gave no answer to ${method} within ${String(timeoutMs)} ms.`,
          ),
        );
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (result) => {
          resolve(result as ResultOf<M>);
        },
        reject,
        timer,
      });
      this.socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }

  /**
   * Returns a promise of the next event of a kind from a page, which rejects
   * once none has come in the connection's {@link commandTimeoutMs}, or once
   * the connection closes.
   */
  next(method: string, sessionId: string): Promise<unknown> {
    if (this.closed !== undefined) return Promise.reject(this.closed);
    const timeoutMs = this.commandTimeoutMs;
    return new Promise((resolve, reject) => {
      const waiter = {
        method,
        sessionId,
        resolve,
        reject,
        timer: setTimeout(() => {
          this.waiters = this.waiters.filter((each) => each !== waiter);
          reject(
            new DevToolsLostError(
              `The page sent no ${method} within ${String(timeoutMs)} ms.`,
            ),
          );
        }, timeoutMs),
      };
      this.waiters.push(waiter);
    });
  }

  /**
   * Calls a listener with every event of a kind from a page, and returns a
   * function that stops it.
   */
  on(
    method: string,
    sessionId: string,
    listener: (params: unknown) => void,
  ): () => void {
    const entry = { method, sessionId, listener };
    this.listeners.push(entry);
    return () => {
      this.listeners = this.listeners.filter((each) => each !== entry);
    };
  }

  /**
   * Closes the connection, rejecting every command and event still waited
   * for, and every one asked for later.
   */
  close(): void {
    this.lose("The DevTools connection was closed.");
    this.socket.close();
  }

  /**
   * Sends nothing more, for the first reason it is given: it rejects every
   * command and event still waited for, and every one asked for later, and
   * opens no more pages.
   */
  private lose(reason: string): void {
    this.closed ??= new DevToolsLostError(reason);
    for (const command of this.pending.values()) {
      clearTimeout(command.timer);
      command.reject(this.closed);
    }
    this.pending.clear();
    for (const waiter of this.waiters.splice(0)) {
      clearTimeout(waiter.timer);
      waiter.reject(this.closed);
    }
    this.stopOpeningPages(this.closed);
  }

  /** Settles the command a reply answers, or the waiters an event satisfies. */
  private receive(message: Message): void {
    if (message.id !== undefined) {
      const command = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (command === undefined) return;
      clearTimeout(command.timer);
      if (message.error) command.reject(new Error(message.error.message));
      else command.resolve(message.result);
      return;
    }
    const satisfied = this.waiters.filter(
      (waiter) =>
        waiter.method === message.method &&
        waiter.sessionId === message.sessionId,
    );
    this.waiters = this.waiters.filter((waiter) => !satisfied.includes(waiter));
    for (const waiter of satisfied) {
      clearTimeout(waiter.timer);
      waiter.resolve(message.params);
    }
    for (const { method, sessionId, listener } of this.listeners) {
      if (method === message.method && sessionId === message.sessionId) {
        listener(message.params);
      }
    }
  }
}

/**
 * A page in a browser context of its own, so it starts with nothing stored,
 * driven through DevTools. {@link withPage} opens one.
 */
export class Page {
  private readonly devtools: DevToolsConnection;
  private readonly sessionId: string;

  constructor(devtools: DevToolsConnection, sessionId: string) {
    this.devtools = devtools;
    this.sessionId = sessionId;
  }

  /**
   * Sends a command to this page and returns its result, giving Chrome
   * `timeoutMs` to answer, the connection's usual time unless given.
   */
  send<M extends string>(
    method: M,
    params: object = {},
    timeoutMs?: number,
  ): Promise<ResultOf<M>> {
    return this.devtools.send(method, params, this.sessionId, timeoutMs);
  }

  /**
   * Calls a listener with every event of a kind from this page, and returns
   * a function that stops it. The page sends a domain's events only once the
   * domain is enabled, as `Runtime.enable` does the console's.
   */
  on(method: string, listener: (params: unknown) => void): () => void {
    return this.devtools.on(method, this.sessionId, listener);
  }

  /** Runs a function in the page before its own scripts, on every load. */
  async beforeLoad<A extends unknown[]>(
    fn: (...args: A) => void,
    ...args: A
  ): Promise<void> {
    await this.send("Page.addScriptToEvaluateOnNewDocument", {
      source: call(fn, args),
    });
  }

  /** Navigates the page and waits for it to load. */
  async navigate(url: string): Promise<void> {
    await this.load("Page.navigate", { url });
  }

  /** Reloads the page and waits for it to load. */
  async reload(): Promise<void> {
    await this.load("Page.reload");
  }

  /**
   * Runs a function in the page and returns what it resolves to. The function
   * is sent as its source, so it can use nothing from the module it is written
   * in, and its arguments and result must survive JSON.
   */
  async evaluate<A extends unknown[], T>(
    fn: (...args: A) => T,
    ...args: A
  ): Promise<Awaited<T>> {
    return this.run<Awaited<T>>(call(fn, args));
  }

  /**
   * Runs a function in the page as {@link evaluate} does, one that may take
   * up to `ms` to resolve, as a wait does, and gives Chrome the connection's
   * usual time to answer beyond that.
   */
  async evaluateFor<A extends unknown[], T>(
    ms: number,
    fn: (...args: A) => T,
    ...args: A
  ): Promise<Awaited<T>> {
    return this.run<Awaited<T>>(
      call(fn, args),
      ms + this.devtools.commandTimeoutMs,
    );
  }

  /**
   * Runs a function in the page as {@link evaluate} does, with helpers it
   * calls by their names, each sent as its source too, so each can use
   * nothing from the module it is written in but the others. It throws,
   * sending nothing, for a helper with no name it can be called by, as an
   * anonymous or a bound function has none, or for a name two helpers share.
   */
  async evaluateWith<A extends unknown[], T>(
    helpers: readonly PageFunction[],
    fn: (...args: A) => T,
    ...args: A
  ): Promise<Awaited<T>> {
    return this.run<Awaited<T>>(call(fn, args, helpers));
  }

  /** Returns a PNG of what the page shows. */
  async screenshot(): Promise<Buffer> {
    const { data } = await this.send("Page.captureScreenshot", {
      format: "png",
    });
    return Buffer.from(data, "base64");
  }

  /**
   * Runs an expression in the page and returns what it resolves to, giving
   * Chrome `timeoutMs` to answer, the connection's usual time unless given.
   */
  private async run<T>(expression: string, timeoutMs?: number): Promise<T> {
    const { result, exceptionDetails } = await this.send(
      "Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true },
      timeoutMs,
    );
    if (exceptionDetails) {
      throw new Error(
        exceptionDetails.exception?.description ?? exceptionDetails.text,
      );
    }
    return result.value as T;
  }

  private async load(method: string, params: object = {}): Promise<void> {
    const loaded = this.devtools.next("Page.loadEventFired", this.sessionId);
    // Handled now, as where the command fails nothing awaits the load, and
    // its time running out would be a rejection nothing heard.
    void loaded.catch(() => undefined);
    await this.send(method, params);
    await loaded;
  }
}

/** A name a helper sent to a page can be declared and called by. */
const HELPER_NAME = /^[A-Za-z_$][\w$]*$/;

/**
 * Returns the source of a call of a function with arguments, sent as JSON,
 * the function made where the helpers it calls are declared by their names.
 * It throws for a helper with no name it can be declared by, as an
 * anonymous or a bound function has none, and for a name two helpers share.
 */
function call(
  fn: PageFunction,
  args: unknown[],
  helpers: readonly PageFunction[] = [],
): string {
  const names = new Set<string>();
  for (const { name } of helpers) {
    if (!HELPER_NAME.test(name)) {
      throw new Error(
        `A helper sent to a page is called by its name, and "${name}" isn't one it can be called by.`,
      );
    }
    if (names.has(name)) {
      throw new Error(`Two helpers sent to a page are named ${name}.`);
    }
    names.add(name);
  }
  const declared = helpers
    .map((helper) => `const ${helper.name} = ${String(helper)};\n`)
    .join("");
  const made =
    helpers.length === 0
      ? `(${String(fn)})`
      : `(() => {\n${declared}return (${String(fn)});\n})()`;
  return `${made}(...${JSON.stringify(args)})`;
}

/** Says how {@link withPage} treats the pages beside the one it opens. */
export interface PageOptions {
  /**
   * Whether a page that fails, in its setup or its use, has its connection
   * open no more pages ({@link DevToolsConnection.stopOpeningPages}) before
   * it hands its place on, as where the failure ends the run, the pages
   * waiting their turn would only wait out their own timeouts. Not unless
   * given.
   */
  readonly stopsOthersOnFailure?: boolean;
}

/**
 * Opens a page at a viewport, in a browser context of its own, once the
 * connection lets another page open, hands it to `use`, and closes the
 * context once `use` settles.
 *
 * Each page is told it has the focus, as the page a player looks at does,
 * so a page opened beside it takes nothing from it. A `use` that opens
 * another page on its connection, which opens one at a time unless told
 * more, waits for itself to close, and so forever.
 */
export async function withPage<T>(
  devtools: DevToolsConnection,
  viewport: Viewport,
  use: (page: Page) => Promise<T>,
  { stopsOthersOnFailure = false }: PageOptions = {},
): Promise<T> {
  const closed = await devtools.reservePage();
  // Called before the context is disposed too, as another page may close
  // meanwhile and hand its place to one waiting.
  const stopOthers = (error: unknown): void => {
    if (stopsOthersOnFailure) devtools.stopOpeningPages(error);
  };
  try {
    const { browserContextId } = await devtools.send(
      "Target.createBrowserContext",
    );
    const dispose = (): Promise<unknown> =>
      devtools.send("Target.disposeBrowserContext", { browserContextId });
    let result: T;
    try {
      const { targetId } = await devtools.send("Target.createTarget", {
        url: "about:blank",
        browserContextId,
      });
      const { sessionId } = await devtools.send("Target.attachToTarget", {
        targetId,
        flatten: true,
      });
      const page = new Page(devtools, sessionId);
      await page.send("Emulation.setDeviceMetricsOverride", {
        ...viewport,
        mobile: false,
      });
      await page.send("Emulation.setFocusEmulationEnabled", { enabled: true });
      await page.send("Page.enable");
      result = await use(page);
    } catch (error) {
      stopOthers(error);
      await dispose().catch(() => undefined);
      throw error;
    }
    await dispose();
    return result;
  } catch (error) {
    stopOthers(error);
    throw error;
  } finally {
    closed();
  }
}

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
  /** How many pages {@link withPage} may have open in it at once, one unless given. */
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
