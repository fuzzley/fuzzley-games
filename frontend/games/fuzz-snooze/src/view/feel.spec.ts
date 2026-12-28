import { type Feel, PINNED_FEEL, feelFor } from "./feel";

describe("PINNED_FEEL", () => {
  // Pinned: a number here changes only at the owner's word, never to let a
  // spec pass.
  it("holds the feel's numbers as the design pins them", () => {
    expect(PINNED_FEEL).toEqual({
      wokenMs: 260,
      wokenScale: 1.12,
      floatAfterMs: 140,
      floatSpeed: 1.2,
      floatGather: 3.4,
      floatSway: 0.18,
      floatSwayMs: 1257,
      floatFade: 2,
      floatGoneAbove: 0.3,

      tufts: 4,
      tuftFly: 0.9,
      tuftFlyMs: 167,
      tuftFall: 0.6,
      tuftMs: 500,
      tuftScale: 0.6,
      ringMs: 300,
      ringFrom: 0.35,
      ringSpeed: 1.6,
      popMs: 300,
      popFrom: 0.2,
      popSpeed: 0.9,
      puffMs: 400,
      puffAlpha: 0.8,
      puffFrom: 0.5,
      puffSpeed: 1.2,
      puffGrowth: 1.5,

      boltMs: 160,
      boltFlickerMs: 50,
      boltCornerEvery: 0.3,
      boltJag: 0.13,
      boltJagLeast: 0.6,
      boltWidth: 0.09,
      boltMissHeight: 2.5,
      boltRugY: 0.95,
      boltRugShort: 0.5,
      shake: 0.12,
      shakeHalvesMs: 77,

      asleepWide: 1.04,
      asleepTall: 0.93,
      breath: 0.02,
      breathMs: 2856,
      sinkerHangs: 0.07,
      stretchWide: 0.95,
      stretchTall: 1.1,
      rockDegrees: 16,
      rockMs: 312.5,
      struckLift: 0.7,

      tumbleTurnMs: 900,
      yawnWobble: 0.15,
      yawnWobbleMs: 900,
      sparkScale: 0.9,

      lookUp: 0.025,
      lookAside: 0.02,
      lookDrowsy: 0.01,
      leanMs: 70,
      leanDegrees: 1.4,
      leanMostDegrees: 10,
      pushLeanDegrees: 8,
      nudge: 1,
      napperLeanDegrees: 8,
      napperLift: 0.5,
      napperHangs: 0.03,
      landingMs: 150,
      sagWide: 1.06,
      sagTall: 0.9,

      settleMs: 600,
      settleDrop: 0.12,

      flockNamedMs: 2600,
      ladderHoldsMs: 1500,
      endCardMs: 1200,
      endBestMs: 1500,
    });
  });
});

describe("feelFor", () => {
  it("leaves the feel as it is where the player welcomes motion", () => {
    expect(feelFor(PINNED_FEEL, true)).toBe(PINNED_FEEL);
  });

  it("throws 1 tuft at a wake and stills what only decorates with Less motion", () => {
    const less = feelFor(PINNED_FEEL, false);
    const changed = Object.entries(less).filter(
      ([name, value]) => value !== PINNED_FEEL[name as keyof Feel],
    );

    expect(Object.fromEntries(changed)).toEqual({
      tufts: 1,
      shake: 0,
      boltFlickerMs: Number.POSITIVE_INFINITY,
      floatSway: 0,
      breath: 0,
      tumbleTurnMs: Number.POSITIVE_INFINITY,
      yawnWobble: 0,
      leanDegrees: 0,
      pushLeanDegrees: 0,
    });
  });
});
