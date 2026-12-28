// @vitest-environment jsdom
// The page `joltAndHold()` runs in, apart from the script's other specs,
// since jsdom breaks the Vite config they import.
import {
  STEADY_FRAME_MS,
  type SteadyClock,
  steadyFrames,
} from "@fz/dev/page-helpers";
import { joltAndHold } from "./capture-screenshots.mjs";

describe("joltAndHold()", () => {
  /** The frame Jolt is pressed on, and how many the page is held into it. */
  const JOLT_AT = 4;
  const IN = 2;

  /** Describes a page on the clock of steady frames, and what its sky heard, with the frame it heard each in. */
  interface SkyPage {
    readonly clock: SteadyClock;
    readonly heard: readonly string[];
  }

  /** Whether the page's frames still run. */
  let drawing = false;

  /**
   * Lays out a page of the game taken up under a card, Paused unless told
   * which, with the score, its frames drawn every {@link STEADY_FRAME_MS} of
   * the spec's fake clock as Phaser asks for them, on {@link steadyFrames}'
   * clock. Resume puts the card away 2 frames on, unless told it stays; the
   * sky, as it hears a key pressed, wakes sleepers for 180 points.
   */
  function skyPage({ card = "Paused", cardStays = false } = {}): SkyPage {
    document.body.innerHTML = `
      <app-readouts><dl>
        <div><dt>Score</dt><dd class="score">18,810</dd></div>
        <div><dt>Wave</dt><dd>14</dd></div>
      </dl></app-readouts>
      <app-board>
        <div class="card"><p class="card-title">${card}</p><button>Resume</button></div>
      </app-board>`;
    let drawn = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => {
        callback((drawn += STEADY_FRAME_MS));
      }, STEADY_FRAME_MS),
    );
    vi.stubGlobal("performance", { now: () => 0 });
    steadyFrames(STEADY_FRAME_MS);
    const clock = Reflect.get(window, "steadyClock") as SteadyClock;
    drawing = true;
    const ask = (): void => {
      if (drawing) window.requestAnimationFrame(ask);
    };
    ask();
    const heard: string[] = [];
    const board = document.querySelector("app-board");
    document.querySelector("button")?.addEventListener("click", () => {
      heard.push(`Resume at frame ${String(clock.frame)}`);
      if (cardStays) return;
      setTimeout(() => {
        document.querySelector(".card")?.remove();
      }, 2 * STEADY_FRAME_MS);
    });
    for (const type of ["keydown", "keyup"]) {
      board?.addEventListener(type, (event) => {
        if (!(event instanceof KeyboardEvent)) return;
        // Phaser reads `keyCode`, which `joltAndHold()` gives the event it makes.
        const keyCode = String(Reflect.get(event, "keyCode"));
        heard.push(
          `${type} ${event.code} ${keyCode} at frame ${String(clock.frame)}`,
        );
        const score = document.querySelector(".score");
        if (type === "keydown" && score) score.textContent = "18,990";
      });
    }
    return { clock, heard };
  }

  // The frames, and the waits joltAndHold() makes between them, run only as
  // the spec moves the clock on, so no test's result hangs on how soon a
  // busy machine runs a timer.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
    drawing = false;
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window, "steadyClock");
    document.body.innerHTML = "";
  });

  it("presses Resume, then X once the card is gone, and holds the page the frames into the jolt", async () => {
    const page = skyPage();

    const jolting = joltAndHold(JOLT_AT, IN);
    await vi.runAllTimersAsync();

    expect({
      held: await jolting,
      heard: page.heard,
      heldAfter: page.clock.heldAfter,
    }).toEqual({
      held: { paused: true, resumed: true, held: true, score: "18,990" },
      heard: [
        "Resume at frame 0",
        "keydown KeyX 88 at frame 4",
        "keyup KeyX 88 at frame 4",
      ],
      heldAfter: JOLT_AT + IN,
    });
  });

  it("jolts nothing while the card still shows", async () => {
    const page = skyPage({ cardStays: true });

    const jolting = joltAndHold(JOLT_AT, IN);
    await vi.runAllTimersAsync();

    expect({ held: await jolting, heard: page.heard }).toEqual({
      held: { paused: true, resumed: false, held: true, score: "18,810" },
      heard: ["Resume at frame 0"],
    });
  });

  it("presses nothing on a game not taken up paused, and holds nothing", async () => {
    const page = skyPage({ card: "Fuzz Snooze" });

    const held = await joltAndHold(JOLT_AT, IN);

    expect({ held, heard: page.heard }).toEqual({
      held: { paused: false, resumed: false, held: false, score: "18,810" },
      heard: [],
    });
  });
});
