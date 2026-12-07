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
  /** How many pages `withPage()` may have open on it at once. */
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
   * Starts listening to a socket, on which `withPage()` opens at most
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
   * `withPage()` opens at most `pagesAtOnce` pages at once, one unless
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
