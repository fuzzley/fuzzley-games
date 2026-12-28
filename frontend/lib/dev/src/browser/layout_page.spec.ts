// @vitest-environment jsdom
import { runInThisContext } from "node:vm";
import { DevToolsConnection, Page } from "./chrome.ts";
import { type Answer, FakeBrowser } from "../testing/fake_browser.ts";
import {
  type Edges,
  type Patience,
  type Settled,
  barOutOfWindow,
  inspectButtonSizes,
  liesInside,
  liesOver,
  patienceFor,
  settleTurn,
} from "./layout_page.ts";
import { settled } from "./screenshots.ts";

/** What a fake page answers a wait with, so the script that sent it goes on. */
const READY: Answer = {
  result: { result: { value: { outcome: "ready", ms: 0, frames: 0 } } },
};

/**
 * Returns the expression `settled()` has the page run to wait for a
 * selector for a least time.
 */
async function sentExpression(
  selector: string,
  timeoutMs: number,
): Promise<string> {
  const browser = new FakeBrowser({ "Runtime.evaluate": READY });
  await settled(
    new Page(new DevToolsConnection(browser), "page"),
    selector,
    timeoutMs,
  );
  return String(browser.last("Runtime.evaluate")?.params["expression"]);
}

/**
 * Has the page's frames drawn a set time apart, on the faked clock, or none
 * drawn at all.
 */
function drawingEvery(frameMs: number | "never"): void {
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) =>
    frameMs === "never"
      ? 0
      : setTimeout(() => {
          draw(performance.now());
        }, frameMs),
  );
}

/**
 * Runs an expression as the page runs it, from its source alone, and
 * returns what it has resolved to so far.
 */
function running(expression: string): () => Settled | undefined {
  // eslint-disable-next-line @typescript-eslint/no-implied-eval -- the page runs it as source too.
  const run = new Function(`return ${expression}`) as () => Promise<Settled>;
  let result: Settled | undefined;
  void run().then((settledAs) => {
    result = settledAs;
  });
  return () => result;
}

describe("patienceFor", () => {
  it("waits as many frames as its time holds at 60 a second, and three times its time at most", () => {
    expect(patienceFor(10_000)).toEqual({
      ms: 10_000,
      frames: 600,
      capMs: 30_000,
    });
  });
});

// settle() runs as the page runs it, from its source alone, so it fails if
// it reaches for anything outside itself, with the page's clock faked, its
// frames drawn a set time apart and its fonts loaded.
describe("settle, as settled() sends it", () => {
  beforeEach(() => {
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  /**
   * Starts settle() in the page, from the source settled() sends, waiting
   * for a selector at least 500 ms and 30 frames, at most 1500 ms, with
   * frames drawn `frameMs` apart, and returns what it has resolved to so
   * far.
   */
  async function settling(
    selector: string,
    frameMs: number | "never" = 16,
  ): Promise<() => Settled | undefined> {
    const expression = await sentExpression(selector, 500);
    drawingEvery(frameMs);
    return running(expression);
  }

  it("resolves as ready once the page matches the selector and has drawn twice more", async () => {
    const settledAs = await settling("main.ready");
    await vi.advanceTimersByTimeAsync(100);

    document.body.innerHTML = '<main class="ready"></main>';
    await vi.advanceTimersByTimeAsync(100);

    expect(settledAs()?.outcome).toBe("ready");
  });

  it("resolves as failed, at once, once the page's board has failed to draw", async () => {
    const settledAs = await settling("main.ready");
    await vi.advanceTimersByTimeAsync(100);

    document.body.innerHTML =
      '<fz-phaser-canvas data-state="failed"></fz-phaser-canvas>';
    await vi.advanceTimersByTimeAsync(20);

    expect(settledAs()?.outcome).toBe("failed");
  });

  it("resolves as ready for a selector that matches a board that failed too, as a script reading which way it went waits", async () => {
    const settledAs = await settling("fz-phaser-canvas[data-state]");

    document.body.innerHTML =
      '<fz-phaser-canvas data-state="failed"></fz-phaser-canvas>';
    await vi.advanceTimersByTimeAsync(100);

    expect(settledAs()?.outcome).toBe("ready");
  });

  it("times out once its least time and frames have passed with nothing matched, saying how long and how many", async () => {
    document.body.innerHTML = "<main></main>";
    const settledAs = await settling("main.ready", 10);

    await vi.advanceTimersByTimeAsync(520);

    expect(settledAs()).toEqual({ outcome: "timeout", ms: 500, frames: 50 });
  });

  it("still waits past its least time where frames come slowly, as it plays as slowly", async () => {
    const settledAs = await settling("main.ready", 200);

    await vi.advanceTimersByTimeAsync(1000);

    expect(settledAs()).toBeUndefined();
  });

  it("times out at its most time, however few frames the page drew", async () => {
    const settledAs = await settling("main.ready", 200);

    await vi.advanceTimersByTimeAsync(1500);

    expect(settledAs()).toEqual({ outcome: "timeout", ms: 1500, frames: 7 });
  });

  it("times out at its most time where the page draws no frame at all", async () => {
    const settledAs = await settling("main.ready", "never");

    await vi.advanceTimersByTimeAsync(1500);

    expect(settledAs()).toEqual({ outcome: "timeout", ms: 1500, frames: 0 });
  });
});

// settleTurn() runs as the page runs it, from its source alone, with the
// page's clock faked and its frames drawn a set time apart.
describe("settleTurn, as a page runs it", () => {
  /** Waits 500 ms and 14 frames at least, 5 s at most. */
  const TURN: Patience = { ms: 500, frames: 14, capMs: 5000 };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /**
   * Starts settleTurn() in the page, from the source a page is sent, its
   * frames drawn `frameMs` apart, and returns what it has resolved to so
   * far.
   */
  async function settlingTurn(
    frameMs: number | "never",
  ): Promise<() => Settled | undefined> {
    const browser = new FakeBrowser({ "Runtime.evaluate": READY });
    await new Page(new DevToolsConnection(browser), "page").evaluate(
      settleTurn,
      TURN,
    );
    const expression = String(
      browser.last("Runtime.evaluate")?.params["expression"],
    );
    drawingEvery(frameMs);
    return running(expression);
  }

  it("is still waiting one frame past its time, where frames come quickly", async () => {
    const settledAs = await settlingTurn(16);

    await vi.advanceTimersByTimeAsync(515);

    expect(settledAs()).toBeUndefined();
  });

  it("resolves two frames past its time, where frames come quickly", async () => {
    const settledAs = await settlingTurn(16);

    await vi.advanceTimersByTimeAsync(532);

    expect(settledAs()?.outcome).toBe("ready");
  });

  it("is still waiting at its 13th frame, though its time has passed, where frames come slowly", async () => {
    const settledAs = await settlingTurn(200);

    await vi.advanceTimersByTimeAsync(2700);

    expect(settledAs()).toBeUndefined();
  });

  it("resolves at its 14th frame, where frames come slowly", async () => {
    const settledAs = await settlingTurn(200);

    await vi.advanceTimersByTimeAsync(2800);

    expect(settledAs()).toEqual({ outcome: "ready", ms: 2800, frames: 14 });
  });

  it("times out at its most time where the page draws no frame at all", async () => {
    const settledAs = await settlingTurn("never");

    await vi.advanceTimersByTimeAsync(5000);

    expect(settledAs()).toEqual({ outcome: "timeout", ms: 5000, frames: 0 });
  });
});

describe("liesInside", () => {
  const ROOM: Edges = { left: 10, top: 20, right: 110, bottom: 220 };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("passes a rectangle on the other's edges, or past them by half a pixel", () => {
    const past = { left: 9.5, top: 19.5, right: 110.5, bottom: 220.5 };

    expect([ROOM, past].map((at) => liesInside(at, ROOM))).toEqual([
      true,
      true,
    ]);
  });

  it.each<[keyof Edges, number]>([
    ["left", 9.4],
    ["top", 19.4],
    ["right", 110.6],
    ["bottom", 220.6],
  ])("fails one further past the other's %s edge", (edge, at) => {
    expect(liesInside({ ...ROOM, [edge]: at }, ROOM)).toBe(false);
  });

  it("holds a rectangle to the window where no other is given", () => {
    vi.stubGlobal("innerWidth", 110);
    vi.stubGlobal("innerHeight", 220);

    expect([
      liesInside(ROOM),
      liesInside({ ...ROOM, right: 111 }),
      liesInside({ ...ROOM, bottom: 221 }),
      liesInside({ ...ROOM, left: -1 }),
      liesInside({ ...ROOM, top: -1 }),
    ]).toEqual([true, false, false, false, false]);
  });
});

describe("liesOver", () => {
  const CARD: Edges = { left: 10, top: 20, right: 110, bottom: 220 };

  it.each<[string, Edges]>([
    ["over its corner", { left: 109.4, top: 219.4, right: 200, bottom: 300 }],
    ["inside it", { left: 40, top: 50, right: 60, bottom: 70 }],
    ["round it", { left: 0, top: 0, right: 200, bottom: 300 }],
  ])("says a rectangle %s lies over it, whichever comes first", (_, at) => {
    expect([liesOver(CARD, at), liesOver(at, CARD)]).toEqual([true, true]);
  });

  it.each<[string, Edges]>([
    ["left of", { left: 0, top: 20, right: 10.5, bottom: 220 }],
    ["right of", { left: 109.5, top: 20, right: 200, bottom: 220 }],
    ["above", { left: 10, top: 0, right: 110, bottom: 20.5 }],
    ["below", { left: 10, top: 219.5, right: 110, bottom: 300 }],
  ])(
    "says one %s it, by half a pixel over at most, doesn't, whichever comes first",
    (_, at) => {
      expect([liesOver(CARD, at), liesOver(at, CARD)]).toEqual([false, false]);
    },
  );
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

describe("inspectButtonSizes", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  /** Lays buttons out on the page, each as it is written and as wide and tall as Chrome measures it. */
  function layButtons(
    ...buttons: readonly (readonly [
      written: string,
      width: number,
      height: number,
    ])[]
  ): void {
    document.body.innerHTML = buttons.map(([written]) => written).join("");
    document.querySelectorAll("button").forEach((button, index) => {
      const [, width, height] = buttons[index] ?? ["", 0, 0];
      vi.spyOn(button, "getBoundingClientRect").mockReturnValue(
        new DOMRect(10, 10, width, height),
      );
    });
  }

  it("says each button under the least across or down, to half a pixel", () => {
    layButtons(
      ["<button>Undo</button>", 43.5, 43.5],
      ["<button>Hint</button>", 43.4, 60],
      ["<button>Shake</button>", 60, 43.4],
    );

    expect(inspectButtonSizes(44)).toEqual([
      "The Hint button is 43.4 by 60 CSS px, under 44 across or down.",
      "The Shake button is 60 by 43.4 CSS px, under 44 across or down.",
    ]);
  });

  it.each([
    ["its label", '<button aria-label="Sound" title="Turn"> On </button>'],
    [
      "its words, where it has no label",
      '<button title="Turn"> Sound </button>',
    ],
    ["its tooltip, where it has neither", '<button title="Sound"></button>'],
  ])("names a button by %s", (_, written) => {
    layButtons([written, 40, 40]);

    expect(inspectButtonSizes(44)).toEqual([
      "The Sound button is 40 by 40 CSS px, under 44 across or down.",
    ]);
  });

  it("leaves a button out of sight be, as in a closed dialog", () => {
    layButtons(
      ["<button>Close</button>", 0, 0],
      ["<button>Undo</button>", 120, 0],
      ["<button>Hint</button>", 0, 44],
    );

    expect(inspectButtonSizes(44)).toEqual([]);
  });

  it("leaves be the buttons its selector matches, and no others", () => {
    layButtons(
      ['<button class="dot">Page 1</button>', 7, 7],
      ['<div class="door"><button class="visit">Guest</button></div>', 25, 52],
      ['<button class="visit">Request</button>', 25, 52],
    );

    expect(inspectButtonSizes(44, ".dot, .door .visit")).toEqual([
      "The Request button is 25 by 52 CSS px, under 44 across or down.",
    ]);
  });

  it("runs in the page from its source alone, called by its name", async () => {
    layButtons(["<button>Hint</button>", 40, 40]);
    // Written as source, as Node hands on a function of a game's script.
    const inspect = runInThisContext(
      "(function inspectPage() { return inspectButtonSizes(44); })",
    ) as () => string[];
    const browser = new FakeBrowser();
    await new Page(new DevToolsConnection(browser), "page").evaluateWith(
      [inspectButtonSizes],
      inspect,
    );

    const problems: unknown = runInThisContext(
      String(browser.last("Runtime.evaluate")?.params["expression"]),
    );

    expect(problems).toEqual([
      "The Hint button is 40 by 40 CSS px, under 44 across or down.",
    ]);
  });
});
