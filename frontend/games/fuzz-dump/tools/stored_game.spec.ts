import { readSavedGame } from "../src/rules/run/saved_game";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import type { ScreenshotApi } from "../src/testing/script_api";
import { loadScreenshotApi, storedGame } from "./stored_game.mjs";

describe("loadScreenshotApi()", () => {
  let api: ScreenshotApi;

  // Vite starts and transforms the game's rules, which takes seconds on a
  // busy machine, so the load runs in a beforeAll, under its own 30 s, and
  // the other specs import SCREENSHOT_API.
  beforeAll(async () => {
    api = await loadScreenshotApi();
  }, 30_000);

  it("loads what the scripts take from the game through Vite, as the specs import it", () => {
    expect({
      boards: api.boards,
      kept: api.keptRun("a-chain"),
      points: api.formatPoints(1470),
      key: api.savedGameKey,
      version: api.savedGameVersion,
      columns: api.columns,
    }).toEqual({
      boards: SCREENSHOT_API.boards,
      kept: SCREENSHOT_API.keptRun("a-chain"),
      points: SCREENSHOT_API.formatPoints(1470),
      key: SCREENSHOT_API.savedGameKey,
      version: SCREENSHOT_API.savedGameVersion,
      columns: SCREENSHOT_API.columns,
    });
  });
});

describe("storedGame()", () => {
  it("stores the game kept under the game's key, stamped with the version the shell takes it up under, which the rules take up", () => {
    const { key, saved, stored } = storedGame(SCREENSHOT_API, "the-shake");

    const kept = JSON.parse(stored) as Record<string, unknown>;
    expect({
      key,
      version: kept["version"],
      score: readSavedGame(kept)?.score,
      saved,
    }).toEqual({
      key: SCREENSHOT_API.savedGameKey,
      version: SCREENSHOT_API.savedGameVersion,
      score: 6100,
      saved: SCREENSHOT_API.keptRun("the-shake"),
    });
  });
});
