import { readFuzzDumpState } from "./fuzz_dump_state";

describe("readFuzzDumpState", () => {
  it("reads back the settings a report holds", () => {
    expect(readFuzzDumpState({ settings: { sound: false } })).toEqual({
      settings: { sound: false },
    });
  });

  it.each([
    [
      "a state that isn't an object",
      7,
      "The game state doesn't fit this build.",
    ],
    [
      "a part this build doesn't know",
      { settings: { sound: true }, board: [] },
      "The game state's board doesn't fit this build.",
    ],
    [
      "settings that aren't an object",
      { settings: "loud" },
      "The game state's settings doesn't fit this build.",
    ],
    [
      "a setting this build doesn't know",
      { settings: { sound: true, speed: "fast" } },
      "The game state's settings.speed doesn't fit this build.",
    ],
    [
      "a sound neither on nor off",
      { settings: { sound: "off" } },
      "The game state's settings.sound doesn't fit this build.",
    ],
  ])("refuses %s, naming it", (_, value, message) => {
    expect(() => readFuzzDumpState(value)).toThrow(message);
  });
});
