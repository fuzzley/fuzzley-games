import { DEPTHS } from "@fz/brick-wall/rules/field";
import { thirdsOf } from "@fz/brick-wall/rules/wall";
import { LEVELS } from "../src/rules/levels/levels";
import { SAVED_GAME_VERSION, restoreGame } from "../src/rules/run/saved_game";
import { MARKS } from "../src/testing/every_level";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import type { ScreenshotApi } from "../src/testing/script_api";
import { LAYOUT_RUN, loadScreenshotApi, storedRun } from "./stored_run.mjs";

describe("loadScreenshotApi", () => {
  let api: ScreenshotApi;

  // Vite starts and transforms the game's rules, which takes seconds on a
  // busy machine, so the load runs in a beforeAll, under its own 30 s, and
  // the other specs import SCREENSHOT_API.
  beforeAll(async () => {
    api = await loadScreenshotApi();
  }, 30_000);

  it("loads what the scripts take from the game through Vite, as the specs import it", () => {
    expect({
      kept: api.keptRun(LAYOUT_RUN),
      version: api.savedGameVersion,
    }).toEqual({
      kept: SCREENSHOT_API.keptRun(LAYOUT_RUN),
      version: SAVED_GAME_VERSION,
    });
  });
});

describe("storedRun", () => {
  it("stores the run kept, stamped with the version the shell takes it up under, paused", () => {
    const { stored } = storedRun(SCREENSHOT_API, LAYOUT_RUN);

    const kept = JSON.parse(stored) as Record<string, unknown>;
    expect({
      version: kept["version"],
      outcome: restoreGame(kept, LEVELS, 2, MARKS)?.run.outcome,
    }).toEqual({ version: SAVED_GAME_VERSION, outcome: "paused" });
  });

  it("hands back the run as the rules keep it", () => {
    const { saved } = storedRun(SCREENSHOT_API, LAYOUT_RUN);

    expect(saved).toEqual(SCREENSHOT_API.keptRun(LAYOUT_RUN));
  });
});

describe("LAYOUT_RUN", () => {
  it("scores five figures, the longest the check holds the bar's figures to beside the game's name", () => {
    const { saved } = storedRun(SCREENSHOT_API, LAYOUT_RUN);

    expect(String(saved.score)).toHaveLength(5);
  });

  // So a page that dropped the run, laying its level out afresh, can't
  // stand the wall where the run kept it by chance.
  it("stands its wall under every row a level opens on, at any depth", () => {
    const { saved } = storedRun(SCREENSHOT_API, LAYOUT_RUN);
    const row = saved.start?.lowestRow ?? Number.POSITIVE_INFINITY;

    expect(DEPTHS.filter((depth) => thirdsOf(depth).opensOn <= row)).toEqual(
      [],
    );
  });
});
