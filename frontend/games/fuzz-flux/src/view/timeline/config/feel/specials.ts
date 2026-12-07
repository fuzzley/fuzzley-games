// Blast, streak, puffer, wisp, frizzball, and pair-swap timing and effect
// detail numbers.

/** Describes special-blast and pair-swap feel numbers. */
export interface SpecialsFeel {
  /** How long after a wave's bunches hop off they strike what stands beside them. */
  readonly struckAfterBunchMs: number;
  /** How long before a blast takes a fuzzball it goes wide-eyed. */
  readonly struckLookMs: number;
  /** How long after a dasher goes off its streaks set out. */
  readonly streaksAfterMs: number;
  /** How far past the board's longer side a streak runs on. */
  readonly streakRunOnSquares: number;
  /** How far a dasher going off stretches along its streaks, as a scale. */
  readonly dasherStretchScale: number;
  /** How narrow it grows across them, as a scale. */
  readonly dasherNarrowScale: number;
  /** How long it takes to stretch out and fade. */
  readonly dasherGoneMs: number;
  /** How far the white ring of two dashers, or a dasher with a puffer, going off spreads. */
  readonly crossRingSquares: number;
  /** How long it takes to spread. */
  readonly crossRingMs: number;
  /** How far a puffer reaches as it goes off: its neighbors in it lean in, and its white ring spreads to it. */
  readonly pufferReachSquares: number;
  /** How far two puffers reach. */
  readonly twoPuffersReachSquares: number;
  /** How long a puffer's neighbors take to spring back from leaning in. */
  readonly pufferLeanBackMs: number;
  /** How big a puffer swells as it bursts. */
  readonly pufferBurstScale: number;
  /** How long it takes to burst and fade. */
  readonly pufferBurstMs: number;
  /** How long its rings take to spread, each as a whole, where `pufferRingMs` is its blast's time a ring out. */
  readonly pufferRingSpreadMs: number;
  /** How far its ring in its color spreads, a share of its reach. */
  readonly pufferInkRing: number;
  /** How long after its white ring that one starts. */
  readonly pufferInkRingAfterMs: number;
  /** How many tufts fly as two puffers go off. */
  readonly twoPuffersTufts: number;
  /** How hard a puffer's tufts fly. */
  readonly pufferTuftPower: number;
  /** How hard two puffers' fly. */
  readonly twoPuffersTuftPower: number;
  /** How far its flash reaches, a share of its reach. */
  readonly pufferFlashReach: number;
  /** How far it pushes back what stands beside it at the least distance, less the farther away. */
  readonly pufferPush: number;
  /** How far past its reach its push goes. */
  readonly pufferPushReach: number;
  /** How long what it pushes takes to go back. */
  readonly pufferPushMs: number;
  /** How long it takes to spring home. */
  readonly pufferPushBackMs: number;
  /** How far aside a wisp's flight bends, each wisp the other way from the last. */
  readonly wispBendSquares: number;
  /** How much of a curved flight's bend it arcs out at its middle. */
  readonly curveArc: number;
  /** How far a curved flight rises at its middle. */
  readonly curveRiseSquares: number;
  /** How many tufts fly where a wisp lands. */
  readonly wispTufts: number;
  /** How far the white ring where it lands spreads. */
  readonly wispRingSquares: number;
  /** How long a ring with no time of its own takes to spread. */
  readonly ringMs: number;
  /** How far the board dims as a frizzball goes off. */
  readonly frizzballDim: number;
  /** How big the frizzball swells as it goes off. */
  readonly frizzballSwellScale: number;
  /** How long it takes to swell. */
  readonly frizzballSwellMs: number;
  /** How long a bolt of static stays. */
  readonly boltMs: number;
  /** How long a fuzzball a bolt reaches takes to stand its fur on end. */
  readonly frizzedLiftMs: number;
  /** How long the fur a frizzball gives a fuzzball takes to grow in. */
  readonly givenFurMs: number;
  /** How long the board takes to brighten once the frizzball has gone off. */
  readonly frizzballUndimMs: number;
  /** How big the frizzball swells as it bursts. */
  readonly frizzballBurstScale: number;
  /** How long it takes to burst and fade. */
  readonly frizzballBurstMs: number;
  /** How many tufts fly as it bursts. */
  readonly frizzballTufts: number;
  /** How hard they fly. */
  readonly frizzballTuftPower: number;
  /** How far its white ring spreads. */
  readonly frizzballRingSquares: number;
  /** How long it takes to spread. */
  readonly frizzballRingMs: number;
  /** How far its flash reaches. */
  readonly frizzballFlashSquares: number;
  /** How long after its static has reached them all a frizzball swapped with a special strikes the first of the fuzzballs it gave that special's fur. */
  readonly frizzballPairAfterMs: number;
  /** How long it takes to reach each after. */
  readonly frizzballPairStepMs: number;
  /** How long after two frizzballs go off they strike the first square. */
  readonly twoFrizzballsStrikeAfterMs: number;
  /** How long they take to reach each after. */
  readonly twoFrizzballsStepMs: number;
  /** How far the board dims as two frizzballs go off. */
  readonly twoFrizzballsDim: number;
  /** How long it stays dim before it brightens. */
  readonly twoFrizzballsDimWaitMs: number;
  /** How long it takes to brighten. */
  readonly twoFrizzballsDimMs: number;
  /** How far their white ring spreads, a share of the board's longer side. */
  readonly twoFrizzballsRing: number;
  /** How long after they go off it starts. */
  readonly twoFrizzballsRingAfterMs: number;
  /** How long it and their ring of static take to spread. */
  readonly twoFrizzballsRingMs: number;
  /** How long after they go off their ring of static, as wide as the board's longer side, starts. */
  readonly twoFrizzballsSparkRingAfterMs: number;
  /** How far the ring of two specials swapped together spreads as one runs into the other. */
  readonly pairRingSquares: number;
  /** How many tufts fly as it does. */
  readonly pairTufts: number;
  /** How hard they fly. */
  readonly pairTuftPower: number;
}

/** The sketch's special-blast and pair-swap feel numbers. */
export const SPECIALS_FEEL: SpecialsFeel = {
  struckAfterBunchMs: 40,
  struckLookMs: 40,
  streaksAfterMs: 40,
  streakRunOnSquares: 4,
  dasherStretchScale: 2.4,
  dasherNarrowScale: 0.5,
  dasherGoneMs: 170,
  crossRingSquares: 2.2,
  crossRingMs: 360,
  pufferReachSquares: 2.6,
  twoPuffersReachSquares: 4.6,
  pufferLeanBackMs: 200,
  pufferBurstScale: 2.4,
  pufferBurstMs: 160,
  pufferRingSpreadMs: 340,
  pufferInkRing: 0.7,
  pufferInkRingAfterMs: 50,
  twoPuffersTufts: 44,
  pufferTuftPower: 2,
  twoPuffersTuftPower: 2.8,
  pufferFlashReach: 0.8,
  pufferPush: 0.12,
  pufferPushReach: 1.6,
  pufferPushMs: 70,
  pufferPushBackMs: 260,
  wispBendSquares: 1.6,
  curveArc: 0.5,
  curveRiseSquares: 0.35,
  wispTufts: 8,
  wispRingSquares: 0.9,
  ringMs: 280,
  frizzballDim: 0.34,
  frizzballSwellScale: 1.25,
  frizzballSwellMs: 200,
  boltMs: 200,
  frizzedLiftMs: 90,
  givenFurMs: 220,
  frizzballUndimMs: 260,
  frizzballBurstScale: 2,
  frizzballBurstMs: 180,
  frizzballTufts: 20,
  frizzballTuftPower: 2,
  frizzballRingSquares: 3.4,
  frizzballRingMs: 420,
  frizzballFlashSquares: 1.6,
  frizzballPairAfterMs: 200,
  frizzballPairStepMs: 90,
  twoFrizzballsStrikeAfterMs: 260,
  twoFrizzballsStepMs: 26,
  twoFrizzballsDim: 0.5,
  twoFrizzballsDimWaitMs: 200,
  twoFrizzballsDimMs: 700,
  twoFrizzballsRing: 1.2,
  twoFrizzballsRingAfterMs: 200,
  twoFrizzballsRingMs: 620,
  twoFrizzballsSparkRingAfterMs: 260,
  pairRingSquares: 1.1,
  pairTufts: 10,
  pairTuftPower: 1.2,
};
