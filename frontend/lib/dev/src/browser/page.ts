import type { DevToolsConnection, ResultOf } from "./devtools.ts";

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

  /**
   * Runs a function in the page before its own scripts, on every load, with
   * helpers it calls by their names, as {@link evaluateWith} does.
   */
  async beforeLoadWith<A extends unknown[]>(
    helpers: readonly PageFunction[],
    fn: (...args: A) => void,
    ...args: A
  ): Promise<void> {
    await this.send("Page.addScriptToEvaluateOnNewDocument", {
      source: call(fn, args, helpers),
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
