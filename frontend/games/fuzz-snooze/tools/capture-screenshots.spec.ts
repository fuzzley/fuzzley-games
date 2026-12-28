import { recordingPrinter } from "@fz/dev/script";
import { keptGame } from "../src/testing/kept_games";
import viteConfig from "../vite.config";
import {
  SHOWN_MOMENT,
  THUMB_WIDTHS,
  run,
  skyFoot,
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

describe("run()", () => {
  it("prints the usage asked for, the game's own dev server its default, and exits with 0", async () => {
    const port = String(viteConfig.server?.port);

    expect(await ran(["--help"])).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          new RegExp(
            `^Usage: yarn capture:screenshots[^]*of Fuzz Snooze[^]*\\(default: http://localhost:${port}/\\)`,
          ),
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints what is wrong with a command line, a blank line and the usage as an error, and exits with 2, before Chrome starts", async () => {
    expect(await ran(["--port", "9011"])).toEqual({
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

describe("skyFoot()", () => {
  it("returns the sky's foot, wall to wall, from the widths asked for down to its edge", () => {
    const sky = { left: 448, top: 97, width: 378, height: 588 };

    expect(skyFoot(sky, 6, 9)).toEqual({
      left: 448,
      top: 433,
      width: 378,
      height: 252,
    });
  });
});

it("shows the whole flock in the thumb, up to the tops of its highest sleepers", () => {
  const { flock } = keptGame(SHOWN_MOMENT).field;
  if (flock === null) throw new Error("The game shown has no flock.");

  const highest = Math.max(...flock.sleepers.map(({ y }) => y));
  expect(highest + 0.5).toBeLessThan(THUMB_WIDTHS);
});
