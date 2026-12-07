import { levelAt } from "@fz/core/levels";
import type { PhaserKeyPress } from "@fz/dev/page-helpers";
import { recordingPrinter } from "@fz/dev/script";
import { ELEMENT_RULES, WIND_RULE } from "../src/rules/elements/element_rules";
import { LEVELS } from "../src/rules/levels/levels";
import {
  type LevelInPlay,
  movePlayed,
  readSavedGame,
} from "../src/rules/run/saved_game";
import { CERTIFICATES, keptAt } from "../src/testing/certificates";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import viteConfig from "../vite.config";
import { MOVE, RUN, run, swapArrow } from "./capture-screenshots.mjs";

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

/** The game's own rules. */
const RULES = { elements: ELEMENT_RULES, wind: WIND_RULE };

/** Returns the level in play the page takes up, and throws where it takes none up. */
function takenUp(): LevelInPlay {
  const inPlay = readSavedGame(SCREENSHOT_API.keptRun(RUN), LEVELS, RULES);
  if (inPlay === null) throw new Error("The page takes no level up.");
  return inPlay;
}

describe("run", () => {
  it("prints the usage asked for, the game's own dev server its default, and exits with 0", async () => {
    const port = String(viteConfig.server?.port);

    expect(await ran(["--help"])).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          new RegExp(
            `^Usage: yarn capture:screenshots[^]*of Fuzz Flux[^]*\\(default: http://localhost:${port}/\\)`,
          ),
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints what is wrong with a command line, a blank line and the usage as an error, and exits with 2, before Chrome starts", async () => {
    expect(await ran(["--port", "9008"])).toEqual({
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

describe("RUN and MOVE", () => {
  it("play the first three moves of the level's certificate on its deal, whose fourth clears it", () => {
    const { set, data } = levelAt(LEVELS, RUN.level);

    expect(keptAt(CERTIFICATES, set.id, data.id, String(RUN.deal))).toEqual([
      ...RUN.moves,
      MOVE,
      expect.anything(),
    ]);
  });

  it("line up four red fuzzballs, which make a dasher, on the level taken up, and keep it on", () => {
    const [from, to] = MOVE;

    const played = movePlayed(takenUp(), { from, to }, RULES);

    expect({
      bunches: played.record.waves[0]?.bunches.map(
        ({ kind, squares, makes }) => ({
          kind,
          squares: squares.length,
          makes: makes?.what,
        }),
      ),
      outcome: played.inPlay.game.outcome,
    }).toEqual({
      bunches: [{ kind: "red", squares: 4, makes: "dasher-down" }],
      outcome: "playing",
    });
  });
});

describe("swapArrow", () => {
  it.each<[number, PhaserKeyPress]>([
    [10, { code: "ArrowRight", keyCode: 39 }],
    [8, { code: "ArrowLeft", keyCode: 37 }],
    [17, { code: "ArrowDown", keyCode: 40 }],
    [1, { code: "ArrowUp", keyCode: 38 }],
  ])("swaps square 9 of a board 8 across toward square %i", (to, arrow) => {
    expect(swapArrow(9, to, 8)).toEqual(arrow);
  });

  it.each([
    ["the last of the row before it", 7],
    ["one past its neighbors", 11],
  ])(
    "swaps square 8 of a board 8 across toward no square but a neighbor, not %s",
    (_, to) => {
      expect(swapArrow(8, to, 8)).toBeNull();
    },
  );
});
