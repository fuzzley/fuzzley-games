import { recordingPrinter } from "@fz/dev/script";
import { FEEL } from "../src/view/moment/feel";
import { idleAt } from "../src/view/moment/idle";
import { frameFor } from "../src/view/moment/sample";
import viteConfig from "../vite.config";
import {
  FRAMES,
  FRAME_MS,
  type SteadyClock,
  run,
  steadyFrames,
} from "./capture-screenshots.mjs";

/**
 * Returns the code the script exits with for a command line that captures
 * nothing, where no server answers, and the lines it printed, as its output
 * and as what went wrong.
 */
async function ran(
  args: readonly string[],
): Promise<{ code: number; out: readonly string[]; err: readonly string[] }> {
  const printer = recordingPrinter();
  const code = await run(args, {
    ...printer,
    answers: () => Promise.resolve(false),
  });
  return { code, out: printer.out, err: printer.err };
}

/**
 * Puts a page's frames, drawn only as the spec draws them, on
 * {@link steadyFrames}' clock of 16 ms frames, and returns the clock and
 * a way to draw the next frame at a time of Chrome's, running every
 * callback asked for since the last.
 */
function steadyPage(): { clock: SteadyClock; draw: (time: number) => void } {
  let asked: FrameRequestCallback[] = [];
  vi.stubGlobal("window", {
    requestAnimationFrame: (callback: FrameRequestCallback) =>
      asked.push(callback),
  });
  vi.stubGlobal("performance", { now: () => 0 });
  steadyFrames(16);
  return {
    clock: Reflect.get(window, "steadyClock") as SteadyClock,
    draw: (time) => {
      const drawing = asked;
      asked = [];
      for (const callback of drawing) callback(time);
    },
  };
}

describe("run", () => {
  it("prints the usage asked for, the game's own dev server its default, and exits with 0", async () => {
    const port = String(viteConfig.server?.port);

    expect(await ran(["--help"])).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          new RegExp(
            `^Usage: yarn capture:screenshots[^]*of Liana's House of Loom[^]*\\(default: http://localhost:${port}/\\)`,
          ),
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints what is wrong with a command line, a blank line and the usage as an error, and exits with 2, before Chrome starts", async () => {
    expect(await ran(["--port", "9009"])).toEqual({
      code: 2,
      out: [],
      err: [
        expect.stringMatching(
          /^Unknown option '--port'[^]*\n\nUsage: yarn capture:screenshots/,
        ) as unknown,
      ],
    });
  });

  it("exits with 1 when nothing answers at the server, saying so, before Chrome starts", async () => {
    expect(await ran(["--url", "http://game.test/"])).toEqual({
      code: 1,
      out: [],
      err: [
        "Nothing answers at http://game.test/; start the game with yarn dev.",
      ],
    });
  });
});

describe("FRAMES", () => {
  // Phaser smooths the first frames' times, so the scene's clock stands a
  // little behind the steady clock's when the page is held.
  it("holds the page while the fuzzball looks ahead, its eyes open, at any time the scene's clock may read by then", () => {
    const times = Array.from({ length: FRAMES * FRAME_MS + 1 }, (_, ms) => ms);

    const idle = times.map((ms) => {
      const frame = idleAt(ms, FEEL, "full", frameFor());
      return { face: frame.face, gaze: [frame.gazeX, frame.gazeY] };
    });

    expect(idle).toEqual(times.map(() => ({ face: "rest", gaze: [0, 0] })));
  });
});

describe("steadyFrames", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stands at 0 until it is started, however many frames Chrome draws", () => {
    const { draw } = steadyPage();
    const times: number[] = [];
    const ask = () => window.requestAnimationFrame((time) => times.push(time));

    ask();
    draw(1000);
    ask();
    draw(1016);

    expect({ times, now: performance.now() }).toEqual({
      times: [0, 0],
      now: 0,
    });
  });

  it("hands every callback of a frame the frame's time once started, a frame on from the last however long Chrome took, and performance.now() reads it", () => {
    const { clock, draw } = steadyPage();
    const times: number[] = [];
    const ask = () => window.requestAnimationFrame((time) => times.push(time));
    clock.started = true;

    ask();
    ask();
    draw(1000.4);
    const first = performance.now();
    ask();
    draw(1100.9);

    expect({ times, first, now: performance.now() }).toEqual({
      times: [16, 16, 32],
      first: 16,
      now: 32,
    });
  });

  it("runs no callback past the frame it is held after, though the frames go on", () => {
    const { clock, draw } = steadyPage();
    const times: number[] = [];
    const ask = () => window.requestAnimationFrame((time) => times.push(time));
    clock.started = true;
    clock.heldAfter = 2;

    for (const time of [5, 6, 7, 8]) {
      ask();
      draw(time);
    }

    expect({ times, frame: clock.frame }).toEqual({
      times: [16, 32],
      frame: 4,
    });
  });
});
