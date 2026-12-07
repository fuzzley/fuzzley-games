import { DevToolsConnection, DevToolsLostError } from "./devtools.ts";
import { FakeBrowser, NEVER, stepsTaken } from "../testing/fake_browser.ts";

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
