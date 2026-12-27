import { SKY_HEIGHT, SKY_WIDTH } from "./field/sky";
import { stepsIn } from "./stepper";
import { PINNED_TUNING } from "./tuning";

describe("PINNED_TUNING", () => {
  // Pinned: a number here changes only at the owner's word, never to let a
  // spec pass.
  it("holds the numbers of the rules as the design pins them", () => {
    expect(PINNED_TUNING).toEqual({
      pace: 1,

      slideSpeed: 6,
      staticMs: 12000,
      staticSlideShare: 0.3,
      drowsyMs: 1200,
      drowsySlide: 0.5,
      drowsyLoss: 1,
      wideMs: 1500,
      pushMs: 800,
      pushWithin: 0.02,

      sparkSpeed: 10,
      sparkEveryMs: 300,
      sparksUp: 1,
      wakeReach: 0.46,
      popReach: 0.4,
      sparkGoneY: 14.5,

      joltReach: 0.6,
      touchReach: 1.2,
      joltStepMs: 70,

      enterY: 14.6,
      enterSpeed: 4,
      startY: 9,
      landY: 1.45,
      lowWithin: 2,
      landMsPerSpark: 1900,
      landSpareSparks: 6,
      landShrink: 0.94,
      landLastWave: 28,
      sinkerBoost: 0.25,
      waveGapMs: 1600,

      hurryShrink: 0.96,
      hurryLeast: 0.55,
      hurryLastWave: 20,

      yawnFromWave: 2,
      yawnLeastMs: 4000,
      yawnMostMs: 8000,
      firstYawnMs: 1500,
      yawnTellMs: 450,
      yawnsUp: 2,
      yawnsUpEveryWaves: 4,
      yawnsUpMost: 4,
      yawnStartsBelow: 0.4,
      yawnSpeed: 2,
      yawnSpeedPerWave: 0.025,
      yawnSpeedLastWave: 15,
      yawnSway: 0.35,
      yawnSwayMs: 2400,
      yawnReachY: 1.1,
      yawnReach: 0.62,
      yawnGoneY: 0.2,

      tumbleFromWave: 4,
      tumbleEveryMs: 6000,
      firstTumbleShare: 0.6,
      tumbleTellMs: 800,
      tumbleSpeed: 3,
      tumbleSpeedPerWave: 0.02,
      tumbleSpeedLastWave: 20,
      tumbleSwing: 1.1,
      bumpReach: 0.82,
      landingPlaceEvery: 0.25,
      lastFew: 3,
      lastGapMs: 450,

      bandPoints: 10,
      bandHeight: 1.7,
      bands: 5,
      joltTimes: 2,
      tumblerPoints: 100,
      napperPoints: 10,
      wavePoints: 100,
    });
  });

  it("fills the static in 720 steps of sliding, whole wall-to-wall slides of 80 steps", () => {
    const { slideSpeed, staticMs } = PINNED_TUNING;
    const wallToWallMs = ((SKY_WIDTH - 1) / slideSpeed) * 1000;

    expect([stepsIn(staticMs), stepsIn(wallToWallMs)]).toEqual([720, 80]);
  });

  it("runs static on 4 steps from one sleeper to the next", () => {
    expect(stepsIn(PINNED_TUNING.joltStepMs)).toBe(4);
  });

  it("brings a flock in from just over the sky, and lets a spark go there", () => {
    const { enterY, sparkGoneY } = PINNED_TUNING;

    expect(Math.min(enterY, sparkGoneY)).toBeGreaterThan(SKY_HEIGHT);
  });
});
