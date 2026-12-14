import { recordingPrinter } from "@fz/dev/script";
import type { RestRecord } from "../src/rules/game/records";
import { createField } from "../src/rules/play/field";
import { FuzzDumpPlay } from "../src/rules/play/play";
import { readSavedGame } from "../src/rules/run/saved_game";
import { SCENES } from "../src/testing/scenes";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import viteConfig from "../vite.config";
import { SHOWN_BOARD, run } from "./capture-screenshots.mjs";
import { storedGame } from "./stored_game.mjs";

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
            `^Usage: yarn capture:screenshots[^]*of Fuzz Dump[^]*\\(default: http://localhost:${port}/\\)`,
          ),
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints what is wrong with a command line, a blank line and the usage as an error, and exits with 2, before Chrome starts", async () => {
    expect(await ran(["--port", "9010"])).toEqual({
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

describe("SHOWN_BOARD", () => {
  it("drops its clump into the gap, filling 4 rows at once, as the design says", () => {
    const { stored } = storedGame(SCREENSHOT_API, SHOWN_BOARD);
    const game = readSavedGame(JSON.parse(stored));
    if (game === null) throw new Error("The page wouldn't take the game up.");
    const play = new FuzzDumpPlay(createField(game));
    const rested: RestRecord[] = [];

    play.advance(16, { commands: [{ type: "drop" }] }, ({ event }) => {
      if (event.type === "rested") rested.push(event.record);
    });

    expect(rested.map(({ waves }) => waves.map(({ rows }) => rows))).toEqual([
      SCENES[SHOWN_BOARD].says.waves,
    ]);
  });
});
