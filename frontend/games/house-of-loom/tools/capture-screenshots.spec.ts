import { STEADY_FRAME_MS } from "@fz/dev/page-helpers";
import { recordingPrinter } from "@fz/dev/script";
import { FEEL } from "../src/view/moment/feel";
import { idleAt } from "../src/view/moment/idle";
import { frameFor } from "../src/view/moment/sample";
import viteConfig from "../vite.config";
import { FRAMES, run } from "./capture-screenshots.mjs";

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
    const times = Array.from(
      { length: FRAMES * STEADY_FRAME_MS + 1 },
      (_, ms) => ms,
    );

    const idle = times.map((ms) => {
      const frame = idleAt(ms, FEEL, "full", frameFor());
      return { face: frame.face, gaze: [frame.gazeX, frame.gazeY] };
    });

    expect(idle).toEqual(times.map(() => ({ face: "rest", gaze: [0, 0] })));
  });
});
