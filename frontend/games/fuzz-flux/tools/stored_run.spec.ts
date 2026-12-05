import { ELEMENT_RULES, WIND_RULE } from "../src/rules/elements/element_rules";
import { LEVELS } from "../src/rules/levels/levels";
import { SAVED_GAME_VERSION, readSavedGame } from "../src/rules/run/saved_game";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import type { ScreenshotApi, ScriptRun } from "../src/testing/script_api";
import { loadScreenshotApi, storedRun } from "./stored_run.mjs";

/** Three's company, level 1, on its deal 1, a move into its certificate. */
const RUN: ScriptRun = { level: 1, deal: 1, moves: [[34, 35]] };

describe("loadScreenshotApi", () => {
  let api: ScreenshotApi;

  // Vite starts and transforms the game's rules, which takes seconds on a
  // busy machine, so the load runs in a beforeAll, under its own 30 s, and
  // the other specs import SCREENSHOT_API.
  beforeAll(async () => {
    api = await loadScreenshotApi();
  }, 30_000);

  it("loads what the scripts take from the game through Vite, as the specs import it", () => {
    expect({ kept: api.keptRun(RUN), version: api.savedGameVersion }).toEqual({
      kept: SCREENSHOT_API.keptRun(RUN),
      version: SAVED_GAME_VERSION,
    });
  });
});

describe("storedRun", () => {
  it("stores the level kept, stamped with the version the shell takes it up under, which the rules take up", () => {
    const stored = storedRun(SCREENSHOT_API, RUN);

    const kept = JSON.parse(stored) as Record<string, unknown>;
    const rules = { elements: ELEMENT_RULES, wind: WIND_RULE };
    expect({
      version: kept["version"],
      moves: readSavedGame(kept, LEVELS, rules)?.moves,
    }).toEqual({ version: SAVED_GAME_VERSION, moves: [{ from: 34, to: 35 }] });
  });

  it("stores the level as the rules keep it", () => {
    const stored = storedRun(SCREENSHOT_API, RUN);

    expect(JSON.parse(stored)).toEqual({
      version: SAVED_GAME_VERSION,
      ...SCREENSHOT_API.keptRun(RUN),
    });
  });
});
