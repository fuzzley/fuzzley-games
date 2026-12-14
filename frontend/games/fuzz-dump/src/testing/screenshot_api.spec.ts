import { formatPoints } from "@fz/core/format";
import { SAVED_GAME } from "../app/play/saved_game";
import { COLUMNS } from "../rules/tray/tray";
import { keptRun } from "./kept_run";
import { SCENE_NAMES, gameOfScene } from "./scenes";
import { SCREENSHOT_API } from "./screenshot_api";

describe("SCREENSHOT_API", () => {
  it("names the design's 13 boards, in its order", () => {
    expect(SCREENSHOT_API.boards).toEqual(SCENE_NAMES);
  });

  it("keeps a game set up on a board by its name", () => {
    expect(SCREENSHOT_API.keptRun("new-shapes")).toEqual(
      keptRun(gameOfScene("new-shapes")),
    );
  });

  it("throws for a board the design doesn't have", () => {
    expect(() => SCREENSHOT_API.keptRun("a-drought")).toThrow(
      'The design has no board named "a-drought".',
    );
  });

  it("keeps the game where and under the version the page takes it up from", () => {
    expect({
      key: SCREENSHOT_API.savedGameKey,
      version: SCREENSHOT_API.savedGameVersion,
    }).toEqual(SAVED_GAME);
  });

  it("says how many squares the tray has across", () => {
    expect(SCREENSHOT_API.columns).toBe(COLUMNS);
  });

  it("writes points as the game writes them", () => {
    expect(SCREENSHOT_API.formatPoints(12_400)).toBe(formatPoints(12_400));
  });
});
