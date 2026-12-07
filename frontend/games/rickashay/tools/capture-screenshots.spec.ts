import { STRAIGHT_UP as STARTING_AIM } from "@fz/brick-wall/view/aim_settings";
import { AIMS_PER_DEGREE } from "@fz/brick-wall/rules/aims";
import { formatPoints } from "@fz/core/format";
import { levelAt } from "@fz/core/levels";
import type { PhaserKeyPress } from "@fz/dev/page-helpers";
import { recordingPrinter } from "@fz/dev/script";
import { LEVELS } from "../src/rules/levels/levels";
import { playRound } from "../src/rules/round/round";
import { describeAim } from "../src/rules/run/describe";
import { SAVED_GAME_VERSION, restoreGame } from "../src/rules/run/saved_game";
import { FLIGHT_RULES } from "../src/rules/tuning";
import { MARKS, certificateOf } from "../src/testing/every_level";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import viteConfig from "../vite.config";
import {
  AIM,
  AIMS_A_PRESS,
  RUN,
  STRAIGHT_UP,
  aimingKeys,
  run,
  shownRun,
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

/** Returns how many times each key is pressed, by its code, its key code and whether Shift is held. */
function countedPresses(
  keys: readonly PhaserKeyPress[],
): Record<string, number> {
  const counted: Record<string, number> = {};
  for (const { code, keyCode, shift } of keys) {
    const key = `${shift ? "Shift+" : ""}${code} ${String(keyCode)}`;
    counted[key] = (counted[key] ?? 0) + 1;
  }
  return counted;
}

/** Returns the run shown as a page takes it up, by the levels' marks. */
function takenUp(): ReturnType<typeof restoreGame> {
  const { stored } = shownRun(SCREENSHOT_API);
  return restoreGame(JSON.parse(stored), LEVELS, 2, MARKS);
}

describe("run", () => {
  it("prints the usage asked for, the game's own dev server its default, and exits with 0", async () => {
    const port = String(viteConfig.server?.port);

    expect(await ran(["--help"])).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          new RegExp(
            `^Usage: yarn capture:screenshots[^]*of Rickaashay[^]*\\(default: http://localhost:${port}/\\)`,
          ),
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints what is wrong with a command line, a blank line and the usage as an error, and exits with 2, before Chrome starts", async () => {
    expect(await ran(["--port", "9007"])).toEqual({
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

describe("shownRun", () => {
  it("stamps the run kept with the version the shell takes it up under, paused two rounds into its level", () => {
    const { stored } = shownRun(SCREENSHOT_API);

    const kept = JSON.parse(stored) as Record<string, unknown>;
    const page = takenUp();
    expect({
      version: kept["version"],
      level: page?.run.level,
      rounds: page?.run.rounds,
      outcome: page?.run.outcome,
    }).toEqual({
      version: SAVED_GAME_VERSION,
      level: RUN.level,
      rounds: 2,
      outcome: "paused",
    });
  });

  it("writes the run's score as the game writes points", () => {
    const shown = shownRun(SCREENSHOT_API);

    const stored = JSON.parse(shown.stored) as { score: number };
    expect(shown.score).toBe(formatPoints(stored.score));
  });

  it("says the aim the keys give the next shot as the game says it", () => {
    const shown = shownRun(SCREENSHOT_API);

    expect(shown.aimed).toBe(describeAim(AIM));
  });
});

describe("aimingKeys", () => {
  it.each([
    [415, { "ArrowLeft 37": 21, "Shift+ArrowLeft 37": 3 }],
    [250, { "ArrowRight 39": 19, "Shift+ArrowRight 39": 2 }],
    [332, { "ArrowLeft 37": 1 }],
    [328, {}],
  ])(
    "presses for aim %i, from straight up, 328, a degree a press and a quarter with Shift, %j",
    (aim, presses) => {
      expect(countedPresses(aimingKeys(aim))).toEqual(presses);
    },
  );
});

describe("STRAIGHT_UP and AIMS_A_PRESS", () => {
  it("are the aim a shot starts from and the aims an arrow's press turns, as the game's aiming has them", () => {
    expect({ STRAIGHT_UP, AIMS_A_PRESS }).toEqual({
      STRAIGHT_UP: STARTING_AIM,
      AIMS_A_PRESS: AIMS_PER_DEGREE,
    });
  });
});

describe("RUN", () => {
  it("plays the first two shots of its level's certificate on its depth", () => {
    const line = certificateOf(levelAt(LEVELS, RUN.level), RUN.depth);

    expect(RUN.shots).toEqual(line?.slice(0, 2));
  });
});

describe("AIM", () => {
  it("lets fly, from where the run's next round starts, a hot shot that rallies 13 and keeps the level on", () => {
    const start = takenUp()?.start;
    if (!start) throw new Error("The run shown keeps no start.");

    const { outcome } = playRound(start, { aim: AIM }, FLIGHT_RULES);

    expect({
      hot: start.hot,
      rally: outcome.rally,
      result: outcome.result,
    }).toEqual({ hot: true, rally: 13, result: "on" });
  });
});
