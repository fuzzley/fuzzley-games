import { layOut } from "../../rules/field/field";
import { reportedGameOf } from "../../rules/run/reported_game";
import { createRun } from "../../rules/run/run";
import { savedFieldOf } from "../../rules/run/saved_field";
import { PINNED_TUNING } from "../../rules/tuning";
import { DEFAULT_SETTINGS, type Settings } from "../settings/settings.service";
import { readFuzzSnoozeState } from "./fuzz_snooze_state";

/** A new game as a report carries it once written out as JSON. */
const REPORTED_GAME = JSON.parse(
  JSON.stringify(
    reportedGameOf(
      createRun({ tuned: false, reported: false }),
      layOut(1, "slow", PINNED_TUNING),
    ),
  ),
) as Record<string, unknown>;

/** Settings a report may hold, each changed from where a player starts. */
const REPORTED: Settings = {
  sound: false,
  speed: "slow",
  lessMotion: true,
  way: "buttons",
  dragSpeed: "fast",
  alwaysSpark: true,
};

describe("readFuzzSnoozeState", () => {
  it("reads back the settings a report holds", () => {
    const { settings } = readFuzzSnoozeState(
      { settings: REPORTED, game: REPORTED_GAME },
      PINNED_TUNING,
    );

    expect(settings).toEqual(REPORTED);
  });

  it("reads back the game a report holds, marked as brought by one, to play on by the numbers given", () => {
    const { game } = readFuzzSnoozeState(
      { settings: REPORTED, game: REPORTED_GAME },
      { ...PINNED_TUNING, slideSpeed: 7 },
    );

    expect(game.marks).toEqual({ tuned: false, reported: true });
    expect(savedFieldOf(game.field)).toEqual(
      savedFieldOf(layOut(1, "slow", PINNED_TUNING)),
    );
    expect(game.field.tuning.slideSpeed).toBe(7);
  });

  it("reads back Less motion left to follow the device", () => {
    const { settings } = readFuzzSnoozeState(
      { settings: { ...REPORTED, lessMotion: null }, game: REPORTED_GAME },
      PINNED_TUNING,
    );

    expect(settings.lessMotion).toBeNull();
  });

  it.each<[string, unknown, string]>([
    ["a state that isn't an object", 7, "The game state"],
    [
      "a part this build doesn't know",
      { settings: DEFAULT_SETTINGS, board: [] },
      "The game state's board",
    ],
    [
      "settings that aren't an object",
      { settings: "loud" },
      "The game state's settings",
    ],
    [
      "a setting this build doesn't know",
      { settings: { ...DEFAULT_SETTINGS, volume: 7 } },
      "The game state's settings.volume",
    ],
    [
      "settings missing one this build keeps",
      { settings: { sound: true } },
      "The game state's settings.speed",
    ],
    [
      "a state with no game",
      { settings: DEFAULT_SETTINGS },
      "The game state's game",
    ],
    [
      "a game with a part this build can't trust",
      {
        settings: DEFAULT_SETTINGS,
        game: {
          ...REPORTED_GAME,
          field: { ...(REPORTED_GAME["field"] as object), wave: -1 },
        },
      },
      "The game state's game.field.wave",
    ],
  ])("refuses %s, naming it", (_, value, part) => {
    expect(() => readFuzzSnoozeState(value, PINNED_TUNING)).toThrow(
      new Error(`${part} doesn't fit this build.`),
    );
  });

  it.each<[keyof Settings, unknown]>([
    ["sound", "off"],
    ["speed", "fast"],
    ["lessMotion", "yes"],
    ["way", "tilt"],
    ["dragSpeed", "crawl"],
    ["alwaysSpark", 1],
  ])("refuses a %s it doesn't offer, naming it", (setting, value) => {
    const settings = { ...DEFAULT_SETTINGS, [setting]: value };

    expect(() =>
      readFuzzSnoozeState({ settings, game: REPORTED_GAME }, PINNED_TUNING),
    ).toThrow(`The game state's settings.${setting} doesn't fit this build.`);
  });
});
