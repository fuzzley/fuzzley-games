// Core move motion, effects, specials, brick hits, goal flights, and gust
// numbers given directly by the design.

/** Describes the core move motion, special, brick, flight, and gust feel numbers. */
export interface DesignMotionFeel {
  /** How long a fuzzball picked up takes to grow. */
  readonly pickUpMs: number;
  /** How big it grows. */
  readonly pickUpScale: number;
  /** How long a swap takes to slide. */
  readonly swapMs: number;
  /** How long a refused swap takes to lean out. */
  readonly refusedOutMs: number;
  /** How long it takes to spring back. */
  readonly refusedBackMs: number;
  /** How far of the way to its neighbor it leans. */
  readonly refusedReach: number;
  /** How long a bunch huddles before it hops off. */
  readonly huddleMs: number;
  /** How far a bunch leans together as it huddles. */
  readonly huddleLean: number;
  /** How long a gathered fuzzball takes to hop off. */
  readonly hopMs: number;
  /** How big it swells as it hops. */
  readonly hopScale: number;
  /** How far through its hop it starts to fade. */
  readonly hopFadeFrom: number;
  /** How far apart along a bunch its fuzzballs hop. */
  readonly hopGapMs: number;
  /** How many tufts each fuzzball of a bunch leaves. */
  readonly bunchTufts: number;
  /** How far apart the bubbles under a bunch's note sound. */
  readonly bubbleGapMs: number;
  /** How long the rest of a bunch takes to run into the special it makes. */
  readonly runInMs: number;
  /** How long a special made takes to settle from its swell. */
  readonly madeMs: number;
  /** How big a special made swells. */
  readonly madeScale: number;
  /** How many times the spring it settles on rings. */
  readonly madeSpringRings: number;
  /** How long its white glow lasts. */
  readonly madeGlowMs: number;
  /** How long its second fur takes to grow in. */
  readonly madeFurMs: number;
  /** How many rings spread as it is made. */
  readonly madeRings: number;
  /** How many tufts fly as it is made. */
  readonly madeTufts: number;
  /** How long the board waits before it falls. */
  readonly fallWaitMs: number;
  /** How long a fall takes before its squares count. */
  readonly fallBaseMs: number;
  /** How long a fall takes for its squares, by the power `fallExponent` of how many. */
  readonly fallPerSquareMs: number;
  /** The power of a fall's squares its time takes. */
  readonly fallExponent: number;
  /** How much a fuzzball stretches along its fall. */
  readonly fallStretch: number;
  /** How far apart the columns start to fall, left to right. */
  readonly laneGapMs: number;
  /** How far apart the fuzzballs of a column start to fall, bottom first. */
  readonly stackGapMs: number;
  /** How long a landing takes to squash and spring back. */
  readonly landMs: number;
  /** How much a landing squashes. */
  readonly landSquash: number;
  /** How long a landing takes to squash. */
  readonly landSquashMs: number;
  /** How long the board waits between waves. */
  readonly waveGapMs: number;
  /** How much quicker each wave after the first plays. */
  readonly quickenPerWave: number;
  /** The quickest a later wave plays, of the first's time. */
  readonly quickest: number;
  /** How long a dasher's streaks take to run a square. */
  readonly dasherSquareMs: number;
  /** How long a puffer takes to breathe in. */
  readonly pufferInMs: number;
  /** How long its blast takes to spread a ring. */
  readonly pufferRingMs: number;
  /** How small it shrinks as it breathes in. */
  readonly pufferShrink: number;
  /** How far its neighbors lean in. */
  readonly pufferLean: number;
  /** How many rings spread as it goes off. */
  readonly pufferRings: number;
  /** How many tufts fly as it goes off. */
  readonly pufferTufts: number;
  /** How long the soft disc where a puffer or a frizzball goes off lasts. */
  readonly flashMs: number;
  /** How far apart two flashes start at the least. */
  readonly flashGapMs: number;
  /** How long a wisp's flight takes. */
  readonly wispMs: number;
  /** How far apart the three wisps of two swapped together set off. */
  readonly wispGapMs: number;
  /** How long a frizzball's static takes to leap to each fuzzball. */
  readonly frizzballStepMs: number;
  /** The longest its static takes to reach them all. */
  readonly frizzballMostMs: number;
  /** How long they stand frizzed before they hop. */
  readonly frizzballHoldMs: number;
  /** How long two specials swapped together wind up before they go off. */
  readonly pairMs: number;
  /** How big the pair swells as it winds up. */
  readonly pairScale: number;
  /** How long a brick's top cushion takes to tumble off. */
  readonly cushionMs: number;
  /** How much it plumps up as it tumbles. */
  readonly cushionPlump: number;
  /** How many tufts follow it. */
  readonly cushionTufts: number;
  /** How long the cushions left take to spring up and settle. */
  readonly pileMs: number;
  /** How low the pile ducks as it is hit. */
  readonly pileDuck: number;
  /** How long a brick's last cushion swells before it bursts. */
  readonly lastLayerMs: number;
  /** How big it swells. */
  readonly lastLayerScale: number;
  /** How many tufts it bursts into. */
  readonly lastLayerTufts: number;
  /** How long a fuzzball's copy takes to fly to its goal. */
  readonly flightMs: number;
  /** How far apart the copies set off. */
  readonly flightGapMs: number;
  /** The most that fly at once, those past it counted with no flight. */
  readonly mostFlights: number;
  /** How long a gust takes to cross the board. */
  readonly gustMs: number;
  /** How far each fuzzball slides toward the new floor as the wind turns, in squares. */
  readonly gustLean: number;
  /** How many tufts each fuzzball against the new floor sheds as the wind turns. */
  readonly gustTufts: number;
}

/** The design's core move motion, special, brick, flight, and gust feel numbers. */
export const DESIGN_MOTION_FEEL: DesignMotionFeel = {
  pickUpMs: 120,
  pickUpScale: 1.14,
  swapMs: 140,
  refusedOutMs: 90,
  refusedBackMs: 150,
  refusedReach: 1 / 3,
  huddleMs: 110,
  huddleLean: 0.07,
  hopMs: 130,
  hopScale: 1.42,
  hopFadeFrom: 0.3,
  hopGapMs: 12,
  bunchTufts: 5,
  bubbleGapMs: 30,
  runInMs: 110,
  madeMs: 420,
  madeScale: 1.5,
  madeSpringRings: 2,
  madeGlowMs: 260,
  madeFurMs: 300,
  madeRings: 2,
  madeTufts: 14,
  fallWaitMs: 70,
  fallBaseMs: 80,
  fallPerSquareMs: 70,
  fallExponent: 0.7,
  fallStretch: 0.08,
  laneGapMs: 16,
  stackGapMs: 12,
  landMs: 240,
  landSquash: 0.18,
  landSquashMs: 60,
  waveGapMs: 90,
  quickenPerWave: 0.06,
  quickest: 0.7,
  dasherSquareMs: 30,
  pufferInMs: 140,
  pufferRingMs: 45,
  pufferShrink: 0.72,
  pufferLean: 0.08,
  pufferRings: 2,
  pufferTufts: 26,
  flashMs: 110,
  flashGapMs: 350,
  wispMs: 480,
  wispGapMs: 90,
  frizzballStepMs: 40,
  frizzballMostMs: 700,
  frizzballHoldMs: 160,
  pairMs: 300,
  pairScale: 1.3,
  cushionMs: 480,
  cushionPlump: 1.7,
  cushionTufts: 6,
  pileMs: 440,
  pileDuck: 0.84,
  lastLayerMs: 70,
  lastLayerScale: 1.14,
  lastLayerTufts: 21,
  flightMs: 480,
  flightGapMs: 35,
  mostFlights: 14,
  gustMs: 520,
  gustLean: 0.25,
  gustTufts: 3,
};
