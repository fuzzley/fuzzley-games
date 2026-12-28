import { formatPoints } from "@fz/core/format";
import { SAVED_GAME } from "../app/play/saved_game";
import { RECORDS } from "../app/stats/records";
import { SKY_WIDTH } from "../rules/field/sky";
import { keptGame } from "./kept_games";
import { SCREENSHOT_API } from "./screenshot_api";

describe("SCREENSHOT_API", () => {
  it("keeps a game under way at a moment", () => {
    expect(SCREENSHOT_API.keptRun("landing")).toEqual(keptGame("landing"));
  });

  it("keeps the game and the records where and under the versions the page reads them from", () => {
    expect({
      game: {
        key: SCREENSHOT_API.savedGameKey,
        version: SCREENSHOT_API.savedGameVersion,
      },
      records: {
        key: SCREENSHOT_API.recordsKey,
        version: SCREENSHOT_API.recordsVersion,
      },
    }).toEqual({ game: SAVED_GAME, records: RECORDS });
  });

  it("writes points as the game writes them", () => {
    expect(SCREENSHOT_API.formatPoints(12_400)).toBe(formatPoints(12_400));
  });

  it("says each wave's line, from the first to the 99th", () => {
    const { waveLines } = SCREENSHOT_API;

    expect([waveLines.length, waveLines[0], waveLines[14]]).toEqual([
      99,
      "Wave 1: Two pillows",
      "Wave 15: Diamond in the fluff",
    ]);
  });

  it("says how wide the sky is", () => {
    expect(SCREENSHOT_API.skyWidth).toBe(SKY_WIDTH);
  });
});
