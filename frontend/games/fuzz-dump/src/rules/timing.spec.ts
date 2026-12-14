import { PINNED_TIMING } from "./timing";

describe("PINNED_TIMING", () => {
  // Pinned: a number here changes only at the owner's word, never to let a
  // spec pass.
  it("holds the feel's numbers as the design pins them", () => {
    expect(PINNED_TIMING).toEqual({
      maxStepsPerFrame: 100,
      fallMsByLevel: [
        1000, 840, 706, 593, 498, 418, 351, 295, 248, 208, 175, 147, 123, 104,
        87,
      ],
      softRowMs: 45,
      keyDelayMs: 167,
      keyRepeatMs: 33,
      settleMs: 500,
      settleRestarts: 12,
      firstWaveAfterMs: 50,
      sparkSquareMs: 20,
      frizzHoldMs: 80,
      hopMs: 150,
      beforeFallMs: 40,
      groupFallMsByRows: [
        125, 159, 189, 215, 240, 263, 285, 306, 326, 346, 365, 383, 401, 419,
        436,
      ],
      betweenWavesMs: 90,
      entryMs: 90,
      rattleMs: 260,
      letGoWithinMs: 220,
      afterTumbleMs: 120,
      nodOffSquareMs: 45,
      nodOffTailMs: 500,
    });
  });

  it("falls a row in 1,000 ms at level 1, 16% less time each level, to level 15", () => {
    const worked = Array.from({ length: 15 }, (_, step) =>
      Math.round(1000 * Math.pow(0.84, step)),
    );

    expect(PINNED_TIMING.fallMsByLevel).toEqual(worked);
  });

  it("lets a group fall in 70 + 55 × rows^0.7 ms, for every fall the tray holds room for", () => {
    const worked = Array.from({ length: 15 }, (_, place) =>
      Math.round(70 + 55 * Math.pow(place + 1, 0.7)),
    );

    expect(PINNED_TIMING.groupFallMsByRows).toEqual(worked);
  });
});
