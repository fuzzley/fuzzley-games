import { SPEEDS, SPEED_INFO, isSpeed, tuningAt } from "./speed";
import { PINNED_TUNING } from "./tuning";

describe("SPEED_INFO", () => {
  it("has the sleepers go at 3/4 of Normal's pace on Slow", () => {
    expect(SPEED_INFO.slow.pace / SPEED_INFO.normal.pace).toBe(0.75);
  });
});

describe("isSpeed", () => {
  it.each(SPEEDS)("knows %s", (speed) => {
    expect(isSpeed(speed)).toBe(true);
  });

  it.each(["fast", "Normal", "", 1, null, undefined])("refuses %j", (value) => {
    expect(isSpeed(value)).toBe(false);
  });
});

describe("tuningAt", () => {
  it("leaves the numbers as they are at Normal", () => {
    expect(tuningAt("normal", PINNED_TUNING)).toEqual(PINNED_TUNING);
  });

  it("slows the pace alone at Slow, from the pace it is handed", () => {
    const quick = { ...PINNED_TUNING, pace: 2 };

    expect(tuningAt("slow", quick)).toEqual({ ...quick, pace: 1.5 });
  });
});
