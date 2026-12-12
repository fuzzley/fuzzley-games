import { MemoryStorage } from "../testing";
import {
  RELOAD_GAP_MS,
  type ReloadingPage,
  reloadOnStaleChunks,
} from "./stale_chunks";

/** A page loaded in a tab, as reloadOnStaleChunks() is handed it. */
interface TabPage {
  readonly page: ReloadingPage;
  /** Fails a lazy chunk's load, as Vite says so, and returns whether the failure still reaches the app. */
  readonly failChunk: () => boolean;
  /** How many times the page has been reloaded. */
  readonly reloads: () => number;
}

/** What a {@link pageIn} page is, and what its browser is or refuses. */
interface PageOptions {
  /** The page's path, the Solitaire Collection's unless given. */
  readonly path?: string;
  readonly onLine?: boolean;
  /** Whether it throws on the mere access of session storage, as one set to block site data does. */
  readonly refusesStorage?: boolean;
}

/**
 * Returns a page in a tab whose storage is handed, as each page a tab loads
 * finds what the last one stored there.
 */
function pageIn(
  storage: ReloadingPage["sessionStorage"],
  {
    path = "/play/solitaire/",
    onLine = true,
    refusesStorage = false,
  }: PageOptions = {},
): TabPage {
  const events = new EventTarget();
  let reloads = 0;
  const page: ReloadingPage = {
    addEventListener: (type, listener) => {
      events.addEventListener(type, listener);
    },
    navigator: { onLine },
    location: {
      pathname: path,
      reload: () => {
        reloads += 1;
      },
    },
    get sessionStorage() {
      if (refusesStorage) {
        throw new DOMException("Site data is blocked.", "SecurityError");
      }
      return storage;
    },
  };
  return {
    page,
    failChunk: () =>
      events.dispatchEvent(
        new Event("vite:preloadError", { cancelable: true }),
      ),
    reloads: () => reloads,
  };
}

/**
 * Returns the page a tab loads after one it reloaded for a failed chunk,
 * the clock moved on by `laterMs`, with the helper listening.
 */
function reloadedFor(laterMs: number): TabPage {
  vi.useFakeTimers({ toFake: ["Date"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const storage = new MemoryStorage();
  const stale = pageIn(storage);
  reloadOnStaleChunks(stale.page);
  stale.failChunk();
  vi.setSystemTime(Date.now() + laterMs);
  const reloaded = pageIn(storage);
  reloadOnStaleChunks(reloaded.page);
  return reloaded;
}

describe("reloadOnStaleChunks", () => {
  it("reloads the page when a lazy chunk fails to load", () => {
    const tab = pageIn(new MemoryStorage());
    reloadOnStaleChunks(tab.page);

    tab.failChunk();

    expect(tab.reloads()).toBe(1);
  });

  it("leaves the failure to reach the app as it reloads", () => {
    const tab = pageIn(new MemoryStorage());
    reloadOnStaleChunks(tab.page);

    const reachesApp = tab.failChunk();

    expect(reachesApp).toBe(true);
  });

  it("reloads nothing before a chunk fails", () => {
    const tab = pageIn(new MemoryStorage());

    reloadOnStaleChunks(tab.page);

    expect(tab.reloads()).toBe(0);
  });

  it("doesn't reload the page it reloaded when a chunk fails there too", () => {
    const reloaded = reloadedFor(0);

    reloaded.failChunk();

    expect(reloaded.reloads()).toBe(0);
  });

  it("doesn't reload it again just short of the gap", () => {
    const reloaded = reloadedFor(RELOAD_GAP_MS - 1_000);

    reloaded.failChunk();

    expect(reloaded.reloads()).toBe(0);
  });

  it("reloads it again once the gap has passed, as after a later deploy", () => {
    const reloaded = reloadedFor(RELOAD_GAP_MS);

    reloaded.failChunk();

    expect(reloaded.reloads()).toBe(1);
  });

  it("reloads another app's page in the tab, whatever this one did", () => {
    const storage = new MemoryStorage();
    const solitaire = pageIn(storage);
    reloadOnStaleChunks(solitaire.page);
    solitaire.failChunk();
    const snake = pageIn(storage, { path: "/play/snake/" });
    reloadOnStaleChunks(snake.page);

    snake.failChunk();

    expect(snake.reloads()).toBe(1);
  });

  it("doesn't reload while the browser is offline, nor count it", () => {
    const storage = new MemoryStorage();
    const offline = pageIn(storage, { onLine: false });
    reloadOnStaleChunks(offline.page);
    offline.failChunk();
    const online = pageIn(storage);
    reloadOnStaleChunks(online.page);

    online.failChunk();

    expect([offline.reloads(), online.reloads()]).toEqual([0, 1]);
  });

  it("doesn't reload where the browser refuses session storage", () => {
    const tab = pageIn(new MemoryStorage(), { refusesStorage: true });
    reloadOnStaleChunks(tab.page);

    tab.failChunk();

    expect(tab.reloads()).toBe(0);
  });

  it("doesn't reload where the reload can't be noted", () => {
    const tab = pageIn({
      getItem: () => null,
      setItem: () => {
        throw new DOMException("The store is full.", "QuotaExceededError");
      },
    });
    reloadOnStaleChunks(tab.page);

    tab.failChunk();

    expect(tab.reloads()).toBe(0);
  });
});
