import { tuningAt } from "../speed";
import { closeTo } from "../testing/numbers";
import { PINNED_TUNING } from "../tuning";
import {
  mostYawnsAt,
  sinkSpeedAt,
  tumbleSpeedAt,
  tumbleWaitAt,
  waitShareAt,
  yawnSpeedAt,
} from "./waves";

/** The numbers a game at Slow plays by. */
const SLOW = tuningAt("slow", PINNED_TUNING);

/** Returns how many seconds a wave's flock takes to sink from where it starts to where it lands, with no sinker in it. */
function secondsToLand(
  wave: number,
  sparks: number,
  tuning = PINNED_TUNING,
): number {
  return (tuning.startY - tuning.landY) / sinkSpeedAt(wave, sparks, tuning);
}

describe("sinkSpeedAt", () => {
  it("lands the first wave's flock of 14 sparks in 38 seconds, 1.9 for each spark and 6 to spare", () => {
    expect(secondsToLand(1, 14)).toBeCloseTo(38, 10);
  });

  it.each([
    [10, 14, 22],
    [19, 20, 16],
    [20, 38, 26],
  ])(
    "lands wave %d's flock of %d sparks in %d seconds, to the nearest",
    (wave, sparks, seconds) => {
      expect(Math.round(secondsToLand(wave, sparks))).toBe(seconds);
    },
  );

  it("gives each wave 0.94 of the wave before's time, up to wave 28", () => {
    const shares = [2, 28, 29].map(
      (wave) => secondsToLand(wave, 20) / secondsToLand(wave - 1, 20),
    );

    expect(shares).toEqual(closeTo([0.94, 0.94, 1]));
  });

  it("gives a flock 4/3 as long on Slow", () => {
    expect(secondsToLand(1, 14, SLOW)).toBeCloseTo((38 * 4) / 3, 10);
  });
});

describe("waitShareAt", () => {
  it.each([
    ["the whole wait before the wave they come from", 1, 1],
    ["the whole wait at it", 4, 1],
    ["4% less at each wave after it", 6, 0.96 * 0.96],
    ["no less than 0.55 of it", 19, 0.55],
  ])("has %s", (_, wave, share) => {
    expect(waitShareAt(wave, 4, PINNED_TUNING)).toBe(share);
  });

  it("shortens the wait no more after wave 20", () => {
    const tuning = { ...PINNED_TUNING, hurryLeast: 0.1 };

    const shares = [20, 21].map(
      (wave) => waitShareAt(wave, 4, tuning) / waitShareAt(wave - 1, 4, tuning),
    );

    expect(shares).toEqual(closeTo([0.96, 1]));
  });
});

describe("tumbleWaitAt", () => {
  it("has a tumbler rock every 6 seconds up to wave 4, and 4% sooner each wave after, down to 3.3", () => {
    const waits = [1, 4, 5, 19].map((wave) =>
      tumbleWaitAt(wave, PINNED_TUNING),
    );

    expect(waits).toEqual(closeTo([6000, 6000, 5760, 3300]));
  });

  it("leaves the pace to whoever counts the wait", () => {
    expect(tumbleWaitAt(5, SLOW)).toBe(tumbleWaitAt(5, PINNED_TUNING));
  });
});

describe("mostYawnsAt", () => {
  it("lets 2 yawns up on waves 1 to 3, 3 on waves 4 to 7 and 4 from wave 8", () => {
    const most = [1, 3, 4, 7, 8, 12].map((wave) =>
      mostYawnsAt(wave, PINNED_TUNING),
    );

    expect(most).toEqual([2, 2, 3, 3, 4, 4]);
  });
});

describe("yawnSpeedAt", () => {
  it("has yawns drift at 2.1 widths a second on wave 2, up to 2.75 from wave 15", () => {
    const speeds = [2, 14, 15, 16].map((wave) =>
      yawnSpeedAt(wave, PINNED_TUNING),
    );

    expect(speeds).toEqual(closeTo([2.1, 2.7, 2.75, 2.75]));
  });

  it("has them drift at 3/4 of that on Slow", () => {
    expect(yawnSpeedAt(2, SLOW)).toBeCloseTo(2.1 * 0.75, 10);
  });
});

describe("tumbleSpeedAt", () => {
  it("has tumblers fall at 3.24 widths a second on wave 4, up to 4.2 from wave 20", () => {
    const speeds = [4, 19, 20, 21].map((wave) =>
      tumbleSpeedAt(wave, PINNED_TUNING),
    );

    expect(speeds).toEqual(closeTo([3.24, 4.14, 4.2, 4.2]));
  });

  it("has them fall at 3/4 of that on Slow", () => {
    expect(tumbleSpeedAt(4, SLOW)).toBeCloseTo(3.24 * 0.75, 10);
  });
});
