// @vitest-environment jsdom
import { runInThisContext } from "node:vm";
import { DevToolsConnection, Page } from "./chrome.ts";
import {
  STEADY_FRAME_MS,
  type SteadyClock,
  clickResumeButton,
  dispatchPhaserKey,
  holdSteadyFrames,
  pressPhaserKey,
  steadyFrames,
} from "./page_helpers.ts";
import { FakeBrowser } from "../testing/fake_browser.ts";

/** Captures the fields a Phaser keyboard listener reads from a dispatched KeyboardEvent. */
interface RecordedKey {
  readonly type: string;
  readonly key: string;
  readonly code: string;
  readonly keyCode: number;
  readonly shiftKey: boolean;
  readonly bubbles: boolean;
}

/**
 * Installs a controllable `requestAnimationFrame` driver, runs `steadyFrames`,
 * and returns the installed clock alongside a `draw(browserTimestamp)` trigger.
 */
function installSteady(
  frameMs = STEADY_FRAME_MS,
  started?: boolean,
): {
  clock: SteadyClock;
  draw: (time: number) => void;
} {
  let pending: FrameRequestCallback[] = [];
  window.requestAnimationFrame = (callback) => {
    pending.push(callback);
    return pending.length;
  };
  if (started === undefined) steadyFrames(frameMs);
  else steadyFrames(frameMs, started);
  return {
    clock: Reflect.get(window, "steadyClock") as SteadyClock,
    draw: (time: number) => {
      const batch = pending;
      pending = [];
      for (const callback of batch) callback(time);
    },
  };
}

const originalRaf = window.requestAnimationFrame.bind(window);
const originalNow = performance.now.bind(performance);

afterEach(() => {
  window.requestAnimationFrame = originalRaf;
  performance.now = originalNow;
  Reflect.deleteProperty(window, "steadyClock");
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("steadyFrames", () => {
  it("holds time at 0 until started, then advances by frameMs per distinct browser frame", () => {
    const { clock, draw } = installSteady(16);
    const seen: number[] = [];
    window.requestAnimationFrame((t) => seen.push(t));
    draw(100);

    clock.started = true;
    window.requestAnimationFrame((t) => seen.push(t));
    window.requestAnimationFrame((t) => seen.push(t));
    draw(133);
    window.requestAnimationFrame((t) => seen.push(t));
    draw(250);

    expect({
      seen,
      now: performance.now(),
      frame: clock.frame,
    }).toEqual({
      seen: [0, 16, 16, 32],
      now: 32,
      frame: 2,
    });
  });

  it("advances immediately from load when started is true", () => {
    const { draw } = installSteady(16, true);
    const seen: number[] = [];
    window.requestAnimationFrame((t) => seen.push(t));

    draw(100);

    expect(seen).toEqual([16]);
  });

  it("calls onFrame once before the next frame's callbacks and stops running callbacks past heldAfter", () => {
    const { clock, draw } = installSteady(16, true);
    const events: string[] = [];
    clock.onFrame = (frame) => {
      events.push(`onFrame:${String(frame)}`);
      clock.heldAfter = frame + 1;
    };
    const loop = (t: number): void => {
      events.push(`cb:${String(t)}`);
      window.requestAnimationFrame(loop);
    };
    window.requestAnimationFrame(loop);

    draw(10);
    draw(20);
    draw(30);

    expect({ events, frame: clock.frame }).toEqual({
      events: ["onFrame:1", "cb:16", "cb:32"],
      frame: 3,
    });
  });

  it("runs serialized via Page.beforeLoad without external references", async () => {
    let pending: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (callback) => {
      pending.push(callback);
      return pending.length;
    };
    const browser = new FakeBrowser();
    const page = new Page(new DevToolsConnection(browser), "page");
    await page.beforeLoad(steadyFrames, STEADY_FRAME_MS, true);
    const source = String(
      browser.last("Page.addScriptToEvaluateOnNewDocument")?.params["source"],
    );

    runInThisContext(source);
    const seen: number[] = [];
    window.requestAnimationFrame((t) => seen.push(t));
    const batch = pending;
    pending = [];
    for (const callback of batch) callback(50);

    expect(seen).toEqual([STEADY_FRAME_MS]);
  });
});

describe("holdSteadyFrames", () => {
  it("returns false when no steadyClock is installed", async () => {
    expect(await holdSteadyFrames(5, 1, 0)).toBe(false);
  });

  it("starts the clock, holds after the requested frames, and returns true once reached", async () => {
    vi.useFakeTimers();
    const { draw } = installSteady(16);
    const loop = (): void => {
      window.requestAnimationFrame(loop);
    };
    window.requestAnimationFrame(loop);

    const holding = holdSteadyFrames(2, 10, 100);
    draw(10);
    draw(20);
    draw(30);
    await vi.advanceTimersByTimeAsync(200);

    expect(await holding).toBe(true);
  });

  it("holds relative to the current frame count when frames have already run", async () => {
    vi.useFakeTimers();
    const { draw } = installSteady(16, true);
    const loop = (): void => {
      window.requestAnimationFrame(loop);
    };
    window.requestAnimationFrame(loop);
    draw(10);
    draw(20);

    let resolved: boolean | undefined;
    const holding = holdSteadyFrames(2, 10, 100).then((value) => {
      resolved = value;
      return value;
    });
    draw(30);
    draw(40);
    await vi.advanceTimersByTimeAsync(100);
    const beforePastHold = resolved;
    draw(50);
    await vi.advanceTimersByTimeAsync(200);

    const clock = Reflect.get(window, "steadyClock") as SteadyClock;
    expect({
      beforePastHold,
      held: await holding,
      heldAfter: clock.heldAfter,
      frame: clock.frame,
    }).toEqual({
      beforePastHold: undefined,
      held: true,
      heldAfter: 4,
      frame: 5,
    });
  });

  it("returns false if frames do not advance past heldAfter within maxPolls", async () => {
    vi.useFakeTimers();
    installSteady(16);

    const holding = holdSteadyFrames(5, 2, 50);
    await vi.advanceTimersByTimeAsync(300);

    expect(await holding).toBe(false);
  });

  it("runs serialized via Page.evaluate without external references", async () => {
    vi.useFakeTimers();
    const { draw } = installSteady(16);
    const loop = (): void => {
      window.requestAnimationFrame(loop);
    };
    window.requestAnimationFrame(loop);
    const browser = new FakeBrowser();
    const page = new Page(new DevToolsConnection(browser), "page");
    await page.evaluate(holdSteadyFrames, 1, 5, 50);
    const expression = String(
      browser.last("Runtime.evaluate")?.params["expression"],
    );

    const holding = runInThisContext(expression) as Promise<boolean>;
    draw(10);
    draw(20);
    await vi.advanceTimersByTimeAsync(200);

    expect(await holding).toBe(true);
  });
});

describe("dispatchPhaserKey and pressPhaserKey", () => {
  /** Attaches keydown/keyup listeners to an element and returns the recorded events. */
  function recordKeys(target: EventTarget): RecordedKey[] {
    const recorded: RecordedKey[] = [];
    for (const type of ["keydown", "keyup"]) {
      target.addEventListener(type, (event) => {
        if (!(event instanceof KeyboardEvent)) return;
        recorded.push({
          type: event.type,
          key: event.key,
          code: event.code,
          keyCode: Reflect.get(event, "keyCode"),
          shiftKey: event.shiftKey,
          bubbles: event.bubbles,
        });
      });
    }
    return recorded;
  }

  it("dispatches a single keydown event with keyCode and Space mapped to a space character", () => {
    const board = document.createElement("app-board");
    const recorded = recordKeys(board);

    dispatchPhaserKey(board, "keydown", { code: "Space", keyCode: 32 });

    expect(recorded).toEqual([
      {
        type: "keydown",
        key: " ",
        code: "Space",
        keyCode: 32,
        shiftKey: false,
        bubbles: true,
      },
    ]);
  });

  it("dispatches keydown and keyup with custom key and shiftKey via pressPhaserKey", () => {
    const board = document.createElement("fz-wall-board");
    const recorded = recordKeys(board);

    pressPhaserKey(board, {
      code: "ArrowLeft",
      keyCode: 37,
      key: "Left",
      shift: true,
    });

    expect(recorded).toEqual([
      {
        type: "keydown",
        key: "Left",
        code: "ArrowLeft",
        keyCode: 37,
        shiftKey: true,
        bubbles: true,
      },
      {
        type: "keyup",
        key: "Left",
        code: "ArrowLeft",
        keyCode: 37,
        shiftKey: true,
        bubbles: true,
      },
    ]);
  });

  it("defaults key to code for non-Space keys and ignores null targets", () => {
    const board = document.createElement("app-board");
    const recorded = recordKeys(board);

    dispatchPhaserKey(null, "keydown", { code: "Space", keyCode: 32 });
    pressPhaserKey(null, { code: "Space", keyCode: 32 });
    pressPhaserKey(board, { code: "ArrowUp", keyCode: 38 });
    dispatchPhaserKey(board, "keyup", { code: "ArrowDown", keyCode: 40 });

    expect(
      recorded.map(({ type, key, keyCode }) => [type, key, keyCode]),
    ).toEqual([
      ["keydown", "ArrowUp", 38],
      ["keyup", "ArrowUp", 38],
      ["keyup", "ArrowDown", 40],
    ]);
  });

  it("runs dispatchPhaserKey serialized alone via Page.evaluateWith", async () => {
    const board = document.createElement("app-board");
    document.body.append(board);
    const recorded = recordKeys(board);
    const caller = runInThisContext(`(function trigger() {
      const target = document.querySelector("app-board");
      dispatchPhaserKey(target, "keydown", { code: "Space", keyCode: 32 });
    })`) as () => void;
    const browser = new FakeBrowser();
    const page = new Page(new DevToolsConnection(browser), "page");
    await page.evaluateWith([dispatchPhaserKey], caller);
    const expression = String(
      browser.last("Runtime.evaluate")?.params["expression"],
    );

    runInThisContext(expression);

    expect(
      recorded.map(({ type, key, keyCode }) => [type, key, keyCode]),
    ).toEqual([["keydown", " ", 32]]);
  });

  it("runs pressPhaserKey serialized alone via Page.evaluateWith", async () => {
    const board = document.createElement("app-board");
    document.body.append(board);
    const recorded = recordKeys(board);
    const caller = runInThisContext(`(function trigger() {
      const target = document.querySelector("app-board");
      pressPhaserKey(target, { code: "ArrowRight", keyCode: 39 });
    })`) as () => void;
    const browser = new FakeBrowser();
    const page = new Page(new DevToolsConnection(browser), "page");
    await page.evaluateWith([pressPhaserKey], caller);
    const expression = String(
      browser.last("Runtime.evaluate")?.params["expression"],
    );

    runInThisContext(expression);

    expect(
      recorded.map(({ type, key, keyCode }) => [type, key, keyCode]),
    ).toEqual([
      ["keydown", "ArrowRight", 39],
      ["keyup", "ArrowRight", 39],
    ]);
  });
});

describe("clickResumeButton", () => {
  it("clicks the Resume button inside the default app-board card and returns true", () => {
    document.body.innerHTML =
      '<app-board><div class="card"><button>Restart</button><button> Resume </button></div></app-board>';
    let clicks = 0;
    document.querySelectorAll("button")[1]?.addEventListener("click", () => {
      clicks++;
    });

    const clicked = clickResumeButton();

    expect({ clicked, clicks }).toEqual({ clicked: true, clicks: 1 });
  });

  it("clicks the Resume button inside a custom board selector", () => {
    document.body.innerHTML =
      '<fz-wall-board><div class="card"><button>Resume</button></div></fz-wall-board>';
    let clicks = 0;
    document.querySelector("button")?.addEventListener("click", () => {
      clicks++;
    });

    const clicked = clickResumeButton("fz-wall-board");

    expect({ clicked, clicks }).toEqual({ clicked: true, clicks: 1 });
  });

  it("returns false when no Resume button exists in the board card", () => {
    document.body.innerHTML =
      '<app-board><div class="card"><button>Restart</button></div></app-board>';

    expect(clickResumeButton()).toBe(false);
  });

  it("runs serialized via Page.evaluate without external references", async () => {
    document.body.innerHTML =
      '<fz-wall-board><div class="card"><button>Resume</button></div></fz-wall-board>';
    let clicks = 0;
    document.querySelector("button")?.addEventListener("click", () => {
      clicks++;
    });
    const browser = new FakeBrowser();
    const page = new Page(new DevToolsConnection(browser), "page");
    await page.evaluate(clickResumeButton, "fz-wall-board");
    const expression = String(
      browser.last("Runtime.evaluate")?.params["expression"],
    );

    const clicked = runInThisContext(expression) as boolean;

    expect({ clicked, clicks }).toEqual({ clicked: true, clicks: 1 });
  });
});
