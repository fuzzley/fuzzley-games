import { readSavedGame } from "../src/rules/run/saved_game";
import { PINNED_TUNING } from "../src/rules/tuning";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import type { ScreenshotApi } from "../src/testing/script_api";
import { loadScreenshotApi, storedBest, storedGame } from "./stored_game.mjs";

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
      ...api,
      keptRun: api.keptRun("jolt"),
      formatPoints: api.formatPoints(1470),
    }).toEqual({
      ...SCREENSHOT_API,
      keptRun: SCREENSHOT_API.keptRun("jolt"),
      formatPoints: SCREENSHOT_API.formatPoints(1470),
    });
  });
});

describe("storedGame()", () => {
  it("stores the game kept under the game's key, stamped with the version the shell takes it up under, which the rules take up", () => {
    const { key, saved, stored } = storedGame(SCREENSHOT_API, "landing");

    const kept = JSON.parse(stored) as Record<string, unknown>;
    expect({
      key,
      version: kept["version"],
      wave: readSavedGame(kept, PINNED_TUNING)?.field.wave,
      saved,
    }).toEqual({
      key: SCREENSHOT_API.savedGameKey,
      version: SCREENSHOT_API.savedGameVersion,
      wave: 24,
      saved: SCREENSHOT_API.keptRun("landing"),
    });
  });
});

describe("storedBest()", () => {
  it("stores a best score at Normal where the game keeps its records, under their version", () => {
    expect(storedBest(SCREENSHOT_API, 48_110)).toEqual({
      "fuzz-snooze-records": '{"version":1,"normal":{"best":48110,"played":1}}',
    });
  });
});
