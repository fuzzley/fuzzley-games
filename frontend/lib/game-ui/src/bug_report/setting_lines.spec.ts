import { lessMotionLine, onOrOff } from "./setting_lines";

describe("onOrOff", () => {
  it.each([
    [true, "Play sounds: On"],
    [false, "Play sounds: Off"],
  ])("lists a setting that is %j by its name", (on, line) => {
    expect(onOrOff("Play sounds", on)).toBe(line);
  });
});

describe("lessMotionLine", () => {
  it.each([
    [true, "Less motion: On"],
    [false, "Less motion: Off"],
  ])("lists what the player chose, %j", (chosen, line) => {
    expect(lessMotionLine(chosen, chosen)).toBe(line);
  });

  it.each([
    [true, "Less motion: On (device setting)"],
    [false, "Less motion: Off (device setting)"],
  ])(
    "says it follows the device's setting, %j, until they choose",
    (on, line) => {
      expect(lessMotionLine(null, on)).toBe(line);
    },
  );
});
