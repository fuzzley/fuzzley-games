import { SAVED_GAME } from "./play/saved_game";
import { SETTINGS } from "./settings/settings.service";
import { RECORDS } from "./stats/records";

// What a browser keeps outlives the code: a key renamed, or a version
// changed, passes every other check and loses what every player kept.
describe("the entries the game keeps", () => {
  it("are kept under the keys and versions players' entries are kept under", () => {
    expect([SETTINGS, RECORDS, SAVED_GAME]).toEqual([
      { key: "fuzz-snooze-settings", version: 1 },
      { key: "fuzz-snooze-records", version: 1 },
      { key: "fuzz-snooze-game", version: 1 },
    ]);
  });
});
