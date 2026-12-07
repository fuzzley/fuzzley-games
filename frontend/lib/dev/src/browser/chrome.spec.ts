import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { runInNewContext } from "node:vm";
import {
  type ChromeSearch,
  DevToolsConnection,
  DevToolsLostError,
  type Page,
  findChrome,
  withChrome,
  withPage,
} from "./chrome.ts";
import {
  type Answer,
  FakeBrowser,
  type Reply,
  VIEWPORT,
  stepsTaken,
} from "../testing/fake_browser.ts";

/** An answer Chrome never gives, as a Chrome that has hung. */
const NEVER: Reply = () => new Promise<Answer>(() => undefined);

/** Opens a page on a fake browser and hands it to `use`. */
async function onPage<T>(
  browser: FakeBrowser,
  use: (page: Page) => Promise<T>,
): Promise<T> {
  return withPage(new DevToolsConnection(browser), VIEWPORT, use);
}

/** Returns the contexts a fake browser was told to dispose of, in order. */
function disposed(browser: FakeBrowser): unknown[] {
  return browser.sent
    .filter(({ method }) => method === "Target.disposeBrowserContext")
    .map(({ params }) => params["browserContextId"]);
}

/** Opens some pages on a connection at once, each used for nothing. */
async function openAtOnce(
  devtools: DevToolsConnection,
  count: number,
): Promise<void> {
  await Promise.all(
    Array.from({ length: count }, () =>
      withPage(devtools, VIEWPORT, () => Promise.resolve()),
    ),
  );
}

/** Returns twice a number: a helper a function run in a page calls. */
function double(n: number): number {
  return 2 * n;
}

/** Returns four times a number, through {@link double}: a helper that calls another. */
function quadruple(n: number): number {
  return double(double(n));
}

/** Returns four times the sum of two numbers, through {@link quadruple}. */
function quadrupleSum(a: number, b: number): number {
  return quadruple(a + b);
}

describe("DevToolsConnection", () => {
  it("resolves a command with its reply", async () => {
    const browser = new FakeBrowser({
      "Browser.getVersion": { result: { product: "Chrome/150" } },
    });
    const devtools = new DevToolsConnection(browser);

    const version = await devtools.send("Browser.getVersion");

    expect(version).toEqual({ product: "Chrome/150" });
  });

  it("numbers each command, so each reply finds its own", async () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser);

    await Promise.all([devtools.send("A.one"), devtools.send("A.two")]);

    expect(browser.sent.map((command) => command.id)).toEqual([1, 2]);
  });

  it("rejects a command DevTools refuses", async () => {
    const browser = new FakeBrowser({
      "Page.navigate": { error: "Cannot navigate to invalid URL" },
    });
    const devtools = new DevToolsConnection(browser);

    await expect(
      devtools.send("Page.navigate", { url: "nowhere" }, "page"),
    ).rejects.toThrow("Cannot navigate to invalid URL");
  });

  it("resolves the next event of a kind from a page", async () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser);
    const loaded = devtools.next("Page.loadEventFired", "page");

    browser.emit({ method: "Page.loadEventFired", sessionId: "other" });
    browser.emit({
      method: "Page.loadEventFired",
      sessionId: "page",
      params: { timestamp: 2 },
    });

    expect(await loaded).toEqual({ timestamp: 2 });
  });

  it("calls a listener with every event of a kind from a page, until stopped", () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser);
    const heard: unknown[] = [];
    const stop = devtools.on("Log.entryAdded", "page", (params) => {
      heard.push(params);
    });

    browser.emit({ method: "Log.entryAdded", sessionId: "page", params: 1 });
    browser.emit({ method: "Log.entryAdded", sessionId: "other", params: 2 });
    browser.emit({ method: "Log.entryAdded", sessionId: "page", params: 3 });
    stop();
    browser.emit({ method: "Log.entryAdded", sessionId: "page", params: 4 });

    expect(heard).toEqual([1, 3]);
  });

  it.each([0, 1.5])(
    "throws a RangeError for %s pages open at once",
    (pages) => {
      expect(() => new DevToolsConnection(new FakeBrowser(), pages)).toThrow(
        RangeError,
      );
    },
  );

  it.each([0, 1.5])(
    "refuses %s pages open at once before it opens a socket",
    async (pages) => {
      // A socket opened first would throw a SyntaxError for an address that
      // is no WebSocket's, at once and without the network.
      await expect(
        DevToolsConnection.open("no address", pages),
      ).rejects.toThrow(RangeError);
    },
  );

  it("closes its socket", () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser);

    devtools.close();

    expect(browser.closed).toBe(true);
  });

  it.each([
    ["closes", false, "Chrome closed its DevTools connection."],
    ["fails", true, "Chrome's DevTools connection failed."],
  ])(
    "rejects a command waiting for its answer once its socket %s, as where Chrome crashes",
    async (_, failing, words) => {
      const browser = new FakeBrowser({ "Browser.getVersion": NEVER });
      const devtools = new DevToolsConnection(browser);
      const sent = devtools.send("Browser.getVersion");

      browser.drop({ failing });

      await expect(sent).rejects.toThrow(new DevToolsLostError(words));
    },
  );

  it("rejects the event a page waits for once its socket closes", async () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser);
    const loaded = devtools.next("Page.loadEventFired", "page");

    browser.drop();

    await expect(loaded).rejects.toThrow(
      "Chrome closed its DevTools connection.",
    );
  });

  it("rejects a command sent once its socket has closed, sending nothing", async () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser);
    browser.drop();

    const sent = devtools.send("Browser.getVersion");

    await expect(sent).rejects.toThrow(DevToolsLostError);
    expect(browser.methods()).toEqual([]);
  });

  it("refuses a page asked for once its socket has closed, sending nothing", async () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser);
    browser.drop();

    const opening = withPage(devtools, VIEWPORT, () => Promise.resolve());

    await expect(opening).rejects.toThrow(
      "Chrome closed its DevTools connection.",
    );
    expect(browser.methods()).toEqual([]);
  });

  it("rejects what waits on it once it is closed", async () => {
    const browser = new FakeBrowser({ "Browser.getVersion": NEVER });
    const devtools = new DevToolsConnection(browser);
    const sent = devtools.send("Browser.getVersion");

    devtools.close();

    await expect(sent).rejects.toThrow("The DevTools connection was closed.");
  });
});

describe("DevToolsConnection's time limit", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Returns a connection to a browser that gives Chrome a second to answer. */
  function hasting(browser: FakeBrowser): DevToolsConnection {
    return new DevToolsConnection(browser, 1, 1000);
  }

  it("still waits for an answer a moment short of its time", async () => {
    const devtools = hasting(new FakeBrowser({ "Browser.getVersion": NEVER }));
    let settled = false;
    void devtools.send("Browser.getVersion").finally(() => {
      settled = true;
    });

    await vi.advanceTimersByTimeAsync(999);

    expect(settled).toBe(false);
  });

  it("rejects a command Chrome gives no answer to in its time, as where it hangs", async () => {
    const devtools = hasting(new FakeBrowser({ "Browser.getVersion": NEVER }));
    const failed = expect(devtools.send("Browser.getVersion")).rejects.toThrow(
      new DevToolsLostError(
        "Chrome gave no answer to Browser.getVersion within 1000 ms.",
      ),
    );

    await vi.advanceTimersByTimeAsync(1000);

    await failed;
  });

  it("gives a command the time it is sent with", async () => {
    const devtools = hasting(new FakeBrowser({ "Browser.getVersion": NEVER }));
    const failed = expect(
      devtools.send("Browser.getVersion", {}, undefined, 3000),
    ).rejects.toThrow("within 3000 ms");

    await vi.advanceTimersByTimeAsync(3000);

    await failed;
  });

  it("keeps no time limit for a command once Chrome has answered", async () => {
    const devtools = hasting(new FakeBrowser());

    await devtools.send("Browser.getVersion");

    expect(vi.getTimerCount()).toBe(0);
  });

  it("rejects the event a page waits for once its time has passed without it", async () => {
    const devtools = hasting(new FakeBrowser());
    const failed = expect(
      devtools.next("Page.loadEventFired", "page"),
    ).rejects.toThrow(
      new DevToolsLostError(
        "The page sent no Page.loadEventFired within 1000 ms.",
      ),
    );

    await vi.advanceTimersByTimeAsync(1000);

    await failed;
  });

  it("keeps no time limit for an event once it has come", async () => {
    const browser = new FakeBrowser();
    const devtools = hasting(browser);
    const loaded = devtools.next("Page.loadEventFired", "page");

    browser.emit({ method: "Page.loadEventFired", sessionId: "page" });
    await loaded;

    expect(vi.getTimerCount()).toBe(0);
  });

  it("gives a function that waits in the page its time, and the usual time beyond it", async () => {
    const devtools = hasting(new FakeBrowser({ "Runtime.evaluate": NEVER }));
    const evaluated = withPage(devtools, VIEWPORT, (page) =>
      page.evaluateFor(5000, () => 0),
    );
    const failed = expect(evaluated).rejects.toThrow(
      "Chrome gave no answer to Runtime.evaluate within 6000 ms.",
    );

    await vi.advanceTimersByTimeAsync(6000);

    await failed;
  });

  it("throws a navigation Chrome gives no answer to, its wait for the load running out unheard", async () => {
    const devtools = hasting(new FakeBrowser({ "Page.navigate": NEVER }));
    const navigated = expect(
      withPage(devtools, VIEWPORT, (page) => page.navigate("nowhere")),
    ).rejects.toThrow(
      new DevToolsLostError(
        "Chrome gave no answer to Page.navigate within 1000 ms.",
      ),
    );

    // The wait for the load runs out with the navigation, and a rejection
    // nothing heard fails the run.
    await vi.advanceTimersByTimeAsync(1000);

    await navigated;
  });
});

describe("withPage", () => {
  it("opens the page at the viewport, in a context of its own", async () => {
    const browser = new FakeBrowser();

    await onPage(browser, () => Promise.resolve());

    expect(browser.last("Target.createTarget")?.params).toEqual({
      url: "about:blank",
      browserContextId: "ctx-1",
    });
    expect(browser.last("Emulation.setDeviceMetricsOverride")?.params).toEqual({
      ...VIEWPORT,
      mobile: false,
    });
  });

  it("returns what the page was used for", async () => {
    const browser = new FakeBrowser();

    const result = await onPage(browser, () => Promise.resolve("done"));

    expect(result).toBe("done");
  });

  it("closes the context even when the page's use fails", async () => {
    const browser = new FakeBrowser();

    await onPage(browser, () => Promise.reject(new Error("broken"))).catch(
      () => undefined,
    );

    expect(browser.last("Target.disposeBrowserContext")?.params).toEqual({
      browserContextId: "ctx-1",
    });
  });

  it("propagates the page's error when disposing of its context also fails", async () => {
    const browser = new FakeBrowser({
      "Target.disposeBrowserContext": { error: "context already gone" },
    });

    const using = onPage(browser, () => Promise.reject(new Error("broken")));

    await expect(using).rejects.toThrow("broken");
    expect(disposed(browser)).toEqual(["ctx-1"]);
  });

  it("propagates a failure to dispose of its context when the page's use succeeded", async () => {
    const browser = new FakeBrowser({
      "Target.disposeBrowserContext": { error: "could not dispose" },
    });

    const using = onPage(browser, () => Promise.resolve("done"));

    await expect(using).rejects.toThrow("could not dispose");
  });

  it("tells the page it has the focus, so a page opened beside it takes nothing from it", async () => {
    const browser = new FakeBrowser();

    await onPage(browser, () => Promise.resolve());

    expect(browser.last("Emulation.setFocusEmulationEnabled")).toMatchObject({
      sessionId: "page-1",
      params: { enabled: true },
    });
  });

  it("closes the context each page opened, whichever closes first", async () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser, 2);
    const firstUsed = Promise.withResolvers<undefined>();

    await Promise.all([
      withPage(devtools, VIEWPORT, () => firstUsed.promise),
      withPage(devtools, VIEWPORT, () => Promise.resolve()).then(() => {
        firstUsed.resolve(undefined);
      }),
    ]);

    expect(disposed(browser)).toEqual(["ctx-2", "ctx-1"]);
  });

  it("opens one page at a time on a connection that says no more", async () => {
    const browser = new FakeBrowser();

    await openAtOnce(new DevToolsConnection(browser), 3);

    expect(browser.mostContextsOpen()).toBe(1);
  });

  it("opens as many pages at once as its connection allows, and no more", async () => {
    const browser = new FakeBrowser();

    await openAtOnce(new DevToolsConnection(browser, 2), 5);

    expect(browser.mostContextsOpen()).toBe(2);
  });

  it("opens the pages that wait in the order they asked", async () => {
    const devtools = new DevToolsConnection(new FakeBrowser());
    const opened: number[] = [];

    await Promise.all(
      [0, 1, 2, 3].map((n) =>
        withPage(devtools, VIEWPORT, () => {
          opened.push(n);
          return Promise.resolve();
        }),
      ),
    );

    expect(opened).toEqual([0, 1, 2, 3]);
  });

  it("opens the next page once one's use fails", async () => {
    const devtools = new DevToolsConnection(new FakeBrowser());

    const [, next] = await Promise.allSettled([
      withPage(devtools, VIEWPORT, () => Promise.reject(new Error("broken"))),
      withPage(devtools, VIEWPORT, () => Promise.resolve("done")),
    ]);

    expect(next).toEqual({ status: "fulfilled", value: "done" });
  });

  it("has its connection open no more pages once it fails, where asked, before it hands its place on", async () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser);

    const [, next] = await Promise.allSettled([
      withPage(devtools, VIEWPORT, () => Promise.reject(new Error("broken")), {
        stopsOthersOnFailure: true,
      }),
      withPage(devtools, VIEWPORT, () => Promise.resolve("done")),
    ]);

    expect(next).toEqual({ status: "rejected", reason: new Error("broken") });
    expect(disposed(browser)).toEqual(["ctx-1"]);
  });

  it("has its connection open no more pages before it disposes of its context, as another may close meanwhile", async () => {
    const firstDisposed = Promise.withResolvers<Answer>();
    const browser = new FakeBrowser({
      "Target.disposeBrowserContext": (command) =>
        command.params["browserContextId"] === "ctx-1"
          ? firstDisposed.promise
          : { result: {} },
    });
    const devtools = new DevToolsConnection(browser, 2);
    const stopping = { stopsOthersOnFailure: true };

    await Promise.allSettled([
      withPage(
        devtools,
        VIEWPORT,
        () => Promise.reject(new Error("broken")),
        stopping,
      ),
      // The first page's context is disposed of only once this one closes.
      withPage(devtools, VIEWPORT, () => Promise.resolve(), stopping).finally(
        () => {
          firstDisposed.resolve({ result: {} });
        },
      ),
      withPage(devtools, VIEWPORT, () => Promise.resolve(), stopping),
    ]);

    expect(disposed(browser)).toEqual(["ctx-1", "ctx-2"]);
  });

  it("holds its place till its context is disposed of", async () => {
    const disposing = Promise.withResolvers<undefined>();
    const browser = new FakeBrowser({
      "Target.disposeBrowserContext": () =>
        disposing.promise.then(() => ({ result: {} })),
    });

    const opening = openAtOnce(new DevToolsConnection(browser), 2);
    await stepsTaken();
    disposing.resolve(undefined);
    await opening;

    expect(browser.mostContextsOpen()).toBe(1);
  });

  it("refuses the pages waiting their turn once its connection opens no more, the page open going on", async () => {
    const devtools = new DevToolsConnection(new FakeBrowser());
    const used = Promise.withResolvers<string>();
    const open = withPage(devtools, VIEWPORT, () => used.promise);
    const waiting = withPage(devtools, VIEWPORT, () => Promise.resolve());

    devtools.stopOpeningPages(new Error("A page failed."));

    await expect(waiting).rejects.toThrow("A page failed.");
    used.resolve("done");
    expect(await open).toBe("done");
  });

  it("refuses a page asked for after its connection opens no more, for the first reason it was given", async () => {
    const browser = new FakeBrowser();
    const devtools = new DevToolsConnection(browser);
    devtools.stopOpeningPages(new Error("The first failed."));
    devtools.stopOpeningPages(new Error("The second failed."));

    const opening = withPage(devtools, VIEWPORT, () => Promise.resolve());

    await expect(opening).rejects.toThrow("The first failed.");
    expect(browser.methods()).toEqual([]);
  });
});

describe("DevToolsConnection.reservePage", () => {
  it("hands a page's place on once, however often it says it has closed", async () => {
    const devtools = new DevToolsConnection(new FakeBrowser());
    const closed = await devtools.reservePage();
    const opened: string[] = [];
    void devtools.reservePage().then(() => opened.push("second"));
    void devtools.reservePage().then(() => opened.push("third"));

    closed();
    closed();
    await stepsTaken();

    expect(opened).toEqual(["second"]);
  });
});

describe("Page", () => {
  it("sends its commands to its own session", async () => {
    const browser = new FakeBrowser();

    await onPage(browser, (page) => page.send("Page.bringToFront"));

    expect(browser.last("Page.bringToFront")?.sessionId).toBe("page-1");
  });

  it("navigates and waits for the page to load", async () => {
    const browser = new FakeBrowser();

    await onPage(browser, (page) => page.navigate("http://localhost:9000/"));

    expect(browser.last("Page.navigate")?.params).toEqual({
      url: "http://localhost:9000/",
    });
  });

  it("reloads and waits for the page to load", async () => {
    const browser = new FakeBrowser();

    await onPage(browser, (page) => page.reload());

    expect(browser.methods()).toContain("Page.reload");
  });

  it("runs a function in the page with its arguments", async () => {
    const browser = new FakeBrowser();
    const join = (a: number, b: string): string => `${a}${b}`;

    await onPage(browser, (page) => page.evaluate(join, 1, "x"));

    expect(browser.last("Runtime.evaluate")?.params).toEqual({
      expression: `(${String(join)})(...[1,"x"])`,
      awaitPromise: true,
      returnByValue: true,
    });
  });

  it("runs a function in the page beside the helpers it calls, each in reach of the others", async () => {
    const browser = new FakeBrowser();

    await onPage(browser, (page) =>
      page.evaluateWith([quadruple, double], quadrupleSum, 1, 2),
    );

    const sent = browser.last("Runtime.evaluate")?.params["expression"];
    expect(runInNewContext(String(sent))).toBe(12);
  });

  it.each<[string, (n: number) => number, string]>([
    ["no name", (n) => n, ""],
    ["a bound function's name", double.bind(undefined), "bound double"],
  ])(
    "throws, sending nothing, for a helper of %s, which it can't be called by",
    async (_, helper, name) => {
      const browser = new FakeBrowser();

      const running = onPage(browser, (page) =>
        page.evaluateWith([helper], double, 1),
      );

      await expect(running).rejects.toThrow(
        `"${name}" isn't one it can be called by`,
      );
      expect(browser.last("Runtime.evaluate")).toBeUndefined();
    },
  );

  it("throws, sending nothing, for two helpers of one name", async () => {
    const browser = new FakeBrowser();

    const running = onPage(browser, (page) =>
      page.evaluateWith([double, quadruple, double], quadrupleSum, 1, 2),
    );

    await expect(running).rejects.toThrow(
      "Two helpers sent to a page are named double.",
    );
    expect(browser.last("Runtime.evaluate")).toBeUndefined();
  });

  it("returns what a function run in the page resolves to", async () => {
    const browser = new FakeBrowser({
      "Runtime.evaluate": { result: { result: { value: 42 } } },
    });

    const value = await onPage(browser, (page) => page.evaluate(() => 42));

    expect(value).toBe(42);
  });

  it("throws what a function run in the page threw", async () => {
    const browser = new FakeBrowser({
      "Runtime.evaluate": {
        result: {
          result: {},
          exceptionDetails: {
            text: "Uncaught",
            exception: { description: "Error: no board" },
          },
        },
      },
    });

    const running = onPage(browser, (page) => page.evaluate(() => 0));

    await expect(running).rejects.toThrow("Error: no board");
  });

  it("says a function run in the page threw, when DevTools can't say what", async () => {
    const browser = new FakeBrowser({
      "Runtime.evaluate": {
        result: { result: {}, exceptionDetails: { text: "Uncaught" } },
      },
    });

    const running = onPage(browser, (page) => page.evaluate(() => 0));

    await expect(running).rejects.toThrow("Uncaught");
  });

  it("listens to its own page's events", async () => {
    const browser = new FakeBrowser();
    const heard: unknown[] = [];

    await onPage(browser, (page) => {
      page.on("Runtime.exceptionThrown", (params) => {
        heard.push(params);
      });
      browser.emit({
        method: "Runtime.exceptionThrown",
        sessionId: "page-1",
        params: { exceptionDetails: { text: "Uncaught" } },
      });
      return Promise.resolve();
    });

    expect(heard).toEqual([{ exceptionDetails: { text: "Uncaught" } }]);
  });

  it("runs a function before the page's own scripts", async () => {
    const browser = new FakeBrowser();

    const prepare = (seed: number): void => {
      console.log(seed);
    };

    await onPage(browser, (page) => page.beforeLoad(prepare, 7));

    expect(
      browser.last("Page.addScriptToEvaluateOnNewDocument")?.params,
    ).toEqual({ source: `(${String(prepare)})(...[7])` });
  });

  it("returns a screenshot as the PNG's bytes", async () => {
    const browser = new FakeBrowser({
      "Page.captureScreenshot": {
        result: { data: Buffer.from("png").toString("base64") },
      },
    });

    const png = await onPage(browser, (page) => page.screenshot());

    expect(png.toString()).toBe("png");
  });
});

describe("findChrome", () => {
  /** A search of a Linux machine with only Chromium installed. */
  const search: ChromeSearch = {
    env: {},
    platform: "linux",
    exists: (path) => Promise.resolve(path === "/usr/bin/chromium"),
  };

  it("takes the Chrome asked for", async () => {
    expect(await findChrome("/opt/chrome", search)).toBe("/opt/chrome");
  });

  it("takes the Chrome CHROME_PATH names", async () => {
    const named = { ...search, env: { CHROME_PATH: "/opt/beta" } };

    expect(await findChrome(undefined, named)).toBe("/opt/beta");
  });

  it("takes the first Chrome installed in a usual place", async () => {
    expect(await findChrome(undefined, search)).toBe("/usr/bin/chromium");
  });

  it("says when it finds none", async () => {
    const bare = { ...search, platform: "aix" as const };

    await expect(findChrome(undefined, bare)).rejects.toThrow(
      "Found no Chrome",
    );
  });
});

/**
 * Writes a shell script that stands for Chrome, running `body` with the
 * folder of the profile it is handed as `$profile`, and returns its path.
 */
async function fakeChrome(body: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "fz-dev-chrome-"));
  onTestFinished(() => rm(folder, { recursive: true, force: true }));
  const chrome = join(folder, "chrome");
  const profile =
    "for arg; do case $arg in --user-data-dir=*) profile=${arg#*=};; esac; done";
  await writeFile(chrome, `#!/bin/sh\n${profile}\n${body}\n`, {
    mode: 0o755,
  });
  return chrome;
}

/** What a fake Chrome runs to say where it listens, as Chrome does once it has started. */
const LISTENING = `printf '9222\\n/devtools/browser/fake\\n' > "$profile/DevToolsActivePort"`;

/** What a fake Chrome runs to stay up, deaf to SIGTERM, till it is killed. */
const DEAF = "trap '' TERM";

/** Returns how a spec connects to a fake Chrome: to a fake browser. */
function connectingTo(
  browser: FakeBrowser,
): (url: string) => Promise<DevToolsConnection> {
  return () => Promise.resolve(new DevToolsConnection(browser));
}

describe("withChrome", () => {
  // Node takes Chrome's first option for one of its own it doesn't know, and
  // exits at once, as a Chrome that can't start does.
  it("says when Chrome exits before it starts, and what it said, rather than waiting out its limit", async () => {
    const started = withChrome(
      { chrome: process.execPath, name: "fz-dev-spec" },
      () => Promise.resolve(),
    );

    await expect(started).rejects.toThrow(
      /^Chrome exited \(\d+\) before it started\. Chrome's last words:\n.*bad option: --headless=new\n/,
    );
  });

  // A shell script stands for a Chrome the system kills as it starts.
  it.skipIf(process.platform === "win32")(
    "says when a signal ends Chrome before it starts",
    async () => {
      const folder = await mkdtemp(join(tmpdir(), "fz-dev-chrome-"));
      onTestFinished(() => rm(folder, { recursive: true, force: true }));
      const chrome = join(folder, "chrome");
      await writeFile(chrome, "#!/bin/sh\nkill -KILL $$\n", { mode: 0o755 });

      const started = withChrome({ chrome, name: "fz-dev-spec" }, () =>
        Promise.resolve(),
      );

      await expect(started).rejects.toThrow(
        "Chrome exited (SIGKILL) before it started.",
      );
    },
  );

  it.skipIf(process.platform === "win32")(
    "says when Chrome doesn't start in time, stopping it though it won't stop when told",
    async () => {
      const chrome = await fakeChrome(`${DEAF}\nexec sleep 30`);

      const started = withChrome(
        { chrome, name: "fz-dev-spec" },
        () => Promise.resolve(),
        { launchTimeoutMs: 200, stopGraceMs: 100 },
      );

      await expect(started).rejects.toThrow(
        new Error("Chrome did not start within 200 ms."),
      );
    },
  );

  it.skipIf(process.platform === "win32")(
    "stops Chrome once its use is done, killing it where it won't stop when told",
    async () => {
      const chrome = await fakeChrome(`${DEAF}\n${LISTENING}\nexec sleep 30`);

      const used = withChrome(
        { chrome, name: "fz-dev-spec" },
        () => Promise.resolve("done"),
        { connect: connectingTo(new FakeBrowser()), stopGraceMs: 100 },
      );

      expect(await used).toBe("done");
    },
  );

  it.skipIf(process.platform === "win32")(
    "says what Chrome last wrote where it stops serving the script, as where it crashes",
    async () => {
      const chrome = await fakeChrome(
        `echo 'Received signal 11 SEGV_MAPERR' >&2\n${LISTENING}\nexec sleep 30`,
      );
      const browser = new FakeBrowser({ "Browser.getVersion": NEVER });

      const used = withChrome(
        { chrome, name: "fz-dev-spec" },
        (devtools) => {
          const sent = devtools.send("Browser.getVersion");
          browser.drop();
          return sent;
        },
        { connect: connectingTo(browser) },
      );

      await expect(used).rejects.toThrow(
        new DevToolsLostError(
          "Chrome closed its DevTools connection. Chrome's last words:\nReceived signal 11 SEGV_MAPERR",
        ),
      );
    },
  );

  it.skipIf(process.platform === "win32")(
    "lets go of Chrome's stderr once it has stopped, though a child of its own holds it open",
    async () => {
      const chrome = await fakeChrome(
        `sleep 10 &\necho $! > "$(dirname "$0")/child"\n${LISTENING}\nexec sleep 30`,
      );
      onTestFinished(async () => {
        const child = await readFile(join(dirname(chrome), "child"), "utf8");
        process.kill(Number(child));
      });

      const used = withChrome(
        { chrome, name: "fz-dev-spec" },
        () => Promise.resolve("done"),
        { connect: connectingTo(new FakeBrowser()) },
      );

      expect(await used).toBe("done");
    },
  );

  it.skipIf(process.platform === "win32")(
    "throws an error of the script's own as it is",
    async () => {
      const chrome = await fakeChrome(
        `echo 'Chrome is talkative' >&2\n${LISTENING}\nexec sleep 30`,
      );
      const thrown = new Error("Nothing matched main.");

      const used = withChrome(
        { chrome, name: "fz-dev-spec" },
        () => Promise.reject(thrown),
        { connect: connectingTo(new FakeBrowser()) },
      );

      await expect(used).rejects.toBe(thrown);
    },
  );

  it("says when there is no such Chrome to run", async () => {
    const chrome = join(tmpdir(), "fz-dev-no-such-chrome");

    const started = withChrome({ chrome, name: "fz-dev-spec" }, () =>
      Promise.resolve(),
    );

    await expect(started).rejects.toThrow(/ENOENT/);
  });
});
