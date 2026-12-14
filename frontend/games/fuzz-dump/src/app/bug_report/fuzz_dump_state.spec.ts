import { DEFAULT_SETTINGS } from "../settings/settings.service";
import { readFuzzDumpState } from "./fuzz_dump_state";

/** Settings a report may hold, each changed from where a player starts. */
const REPORTED = {
  sound: false,
  lessMotion: true,
  relaxed: true,
  touch: "buttons",
  flickToDrop: false,
};

describe("readFuzzDumpState", () => {
  it("reads back the settings a report holds", () => {
    expect(readFuzzDumpState({ settings: REPORTED })).toEqual({
      settings: REPORTED,
    });
  });

  it("reads back Less motion left to follow the device", () => {
    expect(
      readFuzzDumpState({ settings: { ...REPORTED, lessMotion: null } }),
    ).toEqual({ settings: { ...REPORTED, lessMotion: null } });
  });

  it.each([
    [
      "a state that isn't an object",
      7,
      "The game state doesn't fit this build.",
    ],
    [
      "a part this build doesn't know",
      { settings: DEFAULT_SETTINGS, board: [] },
      "The game state's board doesn't fit this build.",
    ],
    [
      "settings that aren't an object",
      { settings: "loud" },
      "The game state's settings doesn't fit this build.",
    ],
    [
      "a setting this build doesn't know",
      { settings: { ...DEFAULT_SETTINGS, speed: "fast" } },
      "The game state's settings.speed doesn't fit this build.",
    ],
    [
      "a sound neither on nor off",
      { settings: { ...DEFAULT_SETTINGS, sound: "off" } },
      "The game state's settings.sound doesn't fit this build.",
    ],
    [
      "a Less motion neither on, off nor left to the device",
      { settings: { ...DEFAULT_SETTINGS, lessMotion: "yes" } },
      "The game state's settings.lessMotion doesn't fit this build.",
    ],
    [
      "a Relaxed neither on nor off",
      { settings: { ...DEFAULT_SETTINGS, relaxed: 1 } },
      "The game state's settings.relaxed doesn't fit this build.",
    ],
    [
      "a way to touch this build doesn't offer",
      { settings: { ...DEFAULT_SETTINGS, touch: "tilt" } },
      "The game state's settings.touch doesn't fit this build.",
    ],
    [
      "a Flick to drop neither on nor off",
      { settings: { ...DEFAULT_SETTINGS, flickToDrop: "on" } },
      "The game state's settings.flickToDrop doesn't fit this build.",
    ],
    [
      "settings missing one this build keeps",
      { settings: { sound: true } },
      "The game state's settings.lessMotion doesn't fit this build.",
    ],
  ])("refuses %s, naming it", (_, value, message) => {
    expect(() => readFuzzDumpState(value)).toThrow(message);
  });
});
