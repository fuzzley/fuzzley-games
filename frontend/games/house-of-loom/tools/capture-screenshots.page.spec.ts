// @vitest-environment jsdom
// The page `holdAfter()` and `describeStage()` run in, apart from the
// script's other specs, since jsdom breaks the Vite config they import.
import {
  type SteadyClock,
  describeStage,
  holdAfter,
  steadyFrames,
} from "./capture-screenshots.mjs";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window, "steadyClock");
  document.body.innerHTML = "";
});

describe("holdAfter", () => {
  // The page's timeouts, which its frames and holdAfter() wait on, stand
  // still until the spec runs them; steadyPage() stands its own in for
  // the page's frames and its clock.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  /**
   * Puts the page's frames, each drawn as `asked` draws it, and its clock on
   * {@link steadyFrames}' clock, stand-ins of the spec's taking its patches,
   * so the spec puts the page's own back.
   */
  function steadyPage(asked: (callback: FrameRequestCallback) => void): void {
    vi.stubGlobal("requestAnimationFrame", asked);
    vi.stubGlobal("performance", { now: () => 0 });
    steadyFrames(16);
  }

  /**
   * Runs a page's frames on its timeouts, one every 2 ms, on
   * {@link steadyFrames}' clock, which it returns, standing still until
   * started. No frame is drawn until the spec runs the timers.
   */
  function framesRunning(): SteadyClock {
    let drawn = 0;
    steadyPage((callback) =>
      setTimeout(() => {
        callback((drawn += 16));
      }, 2),
    );
    // Past the frame the clock holds, it hands no callback a frame again,
    // so the page asks for no more.
    const ask = (): void => {
      window.requestAnimationFrame(ask);
    };
    ask();
    return Reflect.get(window, "steadyClock") as SteadyClock;
  }

  it("starts the clock and holds the page the frames on, and says it held it", async () => {
    const clock = framesRunning();

    const holding = holdAfter(3);
    await vi.runAllTimersAsync();

    expect({
      held: await holding,
      started: clock.started,
      heldAfter: clock.heldAfter,
      past: clock.frame > 3,
    }).toEqual({ held: true, started: true, heldAfter: 3, past: true });
  });

  it("says it didn't hold a page whose frames don't run", async () => {
    steadyPage(() => undefined);

    const holding = holdAfter(3);
    await vi.runAllTimersAsync();

    expect(await holding).toBe(false);
  });
});

describe("describeStage", () => {
  /** Lays out a page whose stage drew as it says, with the clingers' shelf open, its well where the stage lies. */
  function stagePage(state: string, well: boolean): void {
    document.body.innerHTML = `
      <app-stage>
        <fz-phaser-canvas data-state="${state}">
          ${well ? '<div class="well"></div>' : ""}
        </fz-phaser-canvas>
      </app-stage>
      <app-shelves>
        <button class="tab" aria-selected="false"><span class="word">Hats</span></button>
        <button class="tab" aria-selected="true"><span class="word">Clingers</span></button>
      </app-shelves>`;
    const element = document.querySelector(".well");
    if (element) {
      vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
        new DOMRect(352, 109, 576, 576),
      );
    }
  }

  it("says, once the placeholder has faded, the stage's state, the shelf open and where the stage lies", async () => {
    vi.useFakeTimers();
    stagePage("ready", true);

    const describing = describeStage();
    await vi.advanceTimersByTimeAsync(800);

    expect(await describing).toEqual({
      state: "ready",
      shelf: "Clingers",
      stage: { left: 352, top: 109, width: 576, height: 576 },
    });
  });

  it("says no stage where its well is missing", async () => {
    vi.useFakeTimers();
    stagePage("failed", false);

    const describing = describeStage();
    await vi.advanceTimersByTimeAsync(800);

    expect(await describing).toEqual({
      state: "failed",
      shelf: "Clingers",
      stage: null,
    });
  });
});
