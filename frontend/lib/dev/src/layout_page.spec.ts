// @vitest-environment jsdom
import { DevToolsConnection, Page } from "./chrome.ts";
import { barOutOfWindow, settleTurn } from "./layout_page.ts";
import { settled } from "./screenshots.ts";
import { FakeBrowser } from "./testing/fake_browser.ts";

/** Returns the expression `settled()` has the page run to wait for a selector. */
async function sentExpression(
  selector: string,
  timeoutMs: number,
): Promise<string> {
  const browser = new FakeBrowser();
  await settled(
    new Page(new DevToolsConnection(browser), "page"),
    selector,
    timeoutMs,
  );
  return String(browser.last("Runtime.evaluate")?.params["expression"]);
}

// settle() runs as the page runs it, from its source alone, so it fails if
// it reaches for anything outside itself, with the page's frames and clock
// faked and its fonts loaded.
describe("settle, as settled() sends it", () => {
  beforeEach(() => {
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  /**
   * Starts settle() in the page, from the source settled() sends, under the
   * page's faked frames and clock, and returns what it resolves to.
   */
  async function settling(
    selector: string,
    timeoutMs: number,
  ): Promise<{ readonly settles: Promise<unknown> }> {
    const expression = await sentExpression(selector, timeoutMs);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "performance"] });
    // eslint-disable-next-line @typescript-eslint/no-implied-eval -- the page runs it as source too.
    const run = new Function(`return ${expression}`) as () => Promise<unknown>;
    return { settles: run() };
  }

  it("resolves to true once the page matches the selector and has drawn twice more", async () => {
    const { settles } = await settling("main.ready", 500);
    await vi.advanceTimersByTimeAsync(100);

    document.body.innerHTML = '<main class="ready"></main>';
    await vi.advanceTimersByTimeAsync(100);

    expect(await settles).toBe(true);
  });

  it("resolves to false once its time has passed with nothing matched", async () => {
    document.body.innerHTML = "<main></main>";
    const { settles } = await settling("main.ready", 500);

    await vi.advanceTimersByTimeAsync(600);

    expect(await settles).toBe(false);
  });
});

// settleTurn() runs as the page runs it, from its source alone, with the
// page's clock faked and its frames drawn a set time apart.
describe("settleTurn, as a page runs it", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /**
   * Starts settleTurn() in the page, from the source a page is sent, waiting
   * 500 ms and 14 frames, its frames drawn `frameMs` apart, and returns a
   * function that says whether it has resolved yet.
   */
  async function settlingTurn(
    frameMs: number,
  ): Promise<{ readonly hasResolved: () => boolean }> {
    const browser = new FakeBrowser();
    await new Page(new DevToolsConnection(browser), "page").evaluate(
      settleTurn,
      500,
      14,
    );
    const expression = String(
      browser.last("Runtime.evaluate")?.params["expression"],
    );
    vi.useFakeTimers({ toFake: ["setTimeout", "performance"] });
    vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) =>
      setTimeout(() => {
        draw(performance.now());
      }, frameMs),
    );
    // eslint-disable-next-line @typescript-eslint/no-implied-eval -- the page runs it as source too.
    const run = new Function(`return ${expression}`) as () => Promise<unknown>;
    let resolved = false;
    void run().then(() => {
      resolved = true;
    });
    return { hasResolved: () => resolved };
  }

  it("is still waiting one frame past its time, where frames come quickly", async () => {
    const { hasResolved } = await settlingTurn(16);

    await vi.advanceTimersByTimeAsync(515);

    expect(hasResolved()).toBe(false);
  });

  it("resolves two frames past its time, where frames come quickly", async () => {
    const { hasResolved } = await settlingTurn(16);

    await vi.advanceTimersByTimeAsync(532);

    expect(hasResolved()).toBe(true);
  });

  it("is still waiting at its 13th frame, though its time has passed, where frames come slowly", async () => {
    const { hasResolved } = await settlingTurn(200);

    await vi.advanceTimersByTimeAsync(2700);

    expect(hasResolved()).toBe(false);
  });

  it("resolves at its 14th frame, where frames come slowly", async () => {
    const { hasResolved } = await settlingTurn(200);

    await vi.advanceTimersByTimeAsync(2800);

    expect(hasResolved()).toBe(true);
  });
});

describe("barOutOfWindow", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  /** Lays a bar of one control out past a 400 px window's right edge. */
  function barOf(control: string): void {
    vi.stubGlobal("innerWidth", 400);
    vi.stubGlobal("innerHeight", 800);
    document.body.innerHTML = `<fz-game-bar>${control}</fz-game-bar>`;
    const button = document.querySelector("fz-game-bar button");
    if (!button) throw new Error("No control.");
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(
      new DOMRect(380, 10, 44, 44),
    );
  }

  it.each([
    ["its label", `<button aria-label="Sound" title="Turn"> On </button>`],
    [
      "its words, where it has no label",
      `<button title="Turn"> Sound </button>`,
    ],
    ["its tooltip, where it has neither", `<button title="Sound"></button>`],
  ])("names a control that runs out of the window by %s", (_, control) => {
    barOf(control);

    expect(barOutOfWindow()).toEqual([
      "The bar's Sound runs out of the window.",
    ]);
  });
});
