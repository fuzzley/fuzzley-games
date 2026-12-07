// Goal-flight, board-cheer, dust, brick, thrown-bit, cage, sleepyhead, and
// burr timing and motion detail numbers.

/** Describes goal-flight, cheer, and element-event feel numbers. */
export interface ElementsFeel {
  /** How long after a fuzzball is gathered its copy sets off to its goal. */
  readonly flightAfterMs: number;
  /** How many copies set off a gap apart before the next starts again with no gap. */
  readonly flightsInTurn: number;
  /** How big a copy is as it sets off to its goal, as a scale. */
  readonly flightScale: number;
  /** How far its fur stands as it flies. */
  readonly flightLift: number;
  /** How much smaller it grows on the way, as a scale. */
  readonly flightShrink: number;
  /** How wide the spread of bends its flight takes, half of it each way. */
  readonly flightBendSpread: number;
  /** How long a fuzzball gathered with no flight takes to be counted. */
  readonly unflownCountMs: number;
  /** How long after a wave's bunches hop off the board cheers. */
  readonly cheerAfterMs: number;
  /** How far apart, a square right or down, the fuzzballs hop as the board cheers. */
  readonly cheerSquareGapMs: number;
  /** How much taller each of the board's cheers stretches a fuzzball than the one before. */
  readonly cheerStretch: number;
  /** How much narrower. */
  readonly cheerNarrow: number;
  /** How long a fuzzball takes to stretch up as it cheers. */
  readonly cheerUpMs: number;
  /** How long it takes to spring back. */
  readonly cheerDownMs: number;
  /** How long it looks happy. */
  readonly cheerHappyMs: number;
  /** How long a square's puff of dust lasts as a layer comes off. */
  readonly dustPuffMs: number;
  /** How much wider a brick's pile spreads as it ducks under a hit. */
  readonly pileSpread: number;
  /** How long its spread takes to spring back. */
  readonly pileSpreadMs: number;
  /** How hard it wobbles side to side as it is hit, dying away. */
  readonly pileWobble: number;
  /** How long its wobble takes to die away. */
  readonly pileWobbleMs: number;
  /** How fast a brick's top cushion flies aside as it tumbles off, at the least, in squares a second, the way its brick's id gives. */
  readonly cushionAsideSpeed: number;
  /** How much faster it may fly aside. */
  readonly cushionAsideSpread: number;
  /** How fast it is thrown up, in squares a second. */
  readonly cushionRiseSpeed: number;
  /** How fast it turns at the least, in radians a second, the way it flies. */
  readonly cushionSpin: number;
  /** How much faster it may turn. */
  readonly cushionSpinSpread: number;
  /** How long it takes to plump up. */
  readonly cushionPlumpMs: number;
  /** The tallest it plumps up to, in the design's units, a hundredth of a square, as its art draws a cushion. */
  readonly cushionMostHeight: number;
  /** How much of its size it loses over its tumble. */
  readonly cushionShrink: number;
  /** How hard its tufts fly. */
  readonly cushionTuftPower: number;
  /** How hard the tufts of a brick's last cushion fly as it bursts. */
  readonly lastLayerTuftPower: number;
  /** How far its thin ring spreads. */
  readonly lastLayerRingSquares: number;
  /** How fast the button it throws up flies aside, at the least, in squares a second, the way its brick's id gives. */
  readonly buttonAsideSpeed: number;
  /** How much faster it may fly aside. */
  readonly buttonAsideSpread: number;
  /** How fast it is thrown up, in squares a second. */
  readonly buttonRiseSpeed: number;
  /** How long it flies. */
  readonly buttonMs: number;
  /** How fast a hard bit thrown loose falls faster, in squares a second each second: a cushion or a button thrown off a brick, or a cage's bar. */
  readonly thrownGravity: number;
  /**
   * How many times its share of its life left a loose bit's opacity is, up
   * to wholly, so it fades only toward its end: a tuft, a cushion or a
   * button thrown off a brick, or a cage's bar.
   */
  readonly looseBitFade: number;
  /** How many hard bits a cage bursts into as it opens, each a bar. */
  readonly cageBits: number;
  /** How far apart across its square they set out. */
  readonly cageBitGapSquares: number;
  /** How fast each flies aside, in squares a second, for each place it sets out from the middle one. */
  readonly cageBitAside: number;
  /** How fast they fly up as they set out, in squares a second, at the least. */
  readonly cageBitRise: number;
  /** How much faster than that each may fly up, by a share of its own, in squares a second. */
  readonly cageBitRiseSpread: number;
  /** How fast each spins, in radians a second, for each place it sets out from the middle one. */
  readonly cageBitSpin: number;
  /** How long a cage's bits fly. */
  readonly cageBitMs: number;
  /** How long after a blast opens its cage a fuzzball yips. */
  readonly yipAfterMs: number;
  /** How long a fuzzball let out of its cage takes to stretch up. */
  readonly freedUpMs: number;
  /** How tall it stretches, as a scale. */
  readonly freedStretch: number;
  /** How narrow, as a scale. */
  readonly freedNarrow: number;
  /** How long it takes to spring back. */
  readonly freedDownMs: number;
  /** How long it looks happy. */
  readonly freedHappyMs: number;
  /** How hard a sleepyhead a blast ruffles shakes its head, dying away. */
  readonly ruffledWobble: number;
  /** How long it shakes its head. */
  readonly ruffledMs: number;
  /** How long after the board lands a sleepyhead on a bed starts to sink to it. */
  readonly bedAfterMs: number;
  /** How long it takes to sink, shrink and fade away. */
  readonly bedMs: number;
  /** How far it sinks, past the board's edge. */
  readonly bedSinkSquares: number;
  /** How small it shrinks as it sinks, as a scale. */
  readonly bedScale: number;
  /** How far apart the sleepyheads a wave puts to bed sink, the board waiting as long for each. */
  readonly bedGapMs: number;
  /** How long before it goes, hopping off, running into the special or staying to become it, a fuzzball of a bunch sheds what it wears, such as a cage opened or a burr brushed off. */
  readonly hopShedLeadMs: number;
  /** How many tufts of a burr fly as a fuzzball of a bunch sheds it. */
  readonly burrInBunchTufts: number;
  /** How many tufts of a burr fly as a bunch beside it or a blast brushes it off. */
  readonly burrOffTufts: number;
  /** How long the fuzzball it came off looks happy. */
  readonly burrOffHappyMs: number;
  /** How long a burr spreading takes to hop across to the fuzzball it spreads to. */
  readonly burrSpreadMs: number;
  /** How far aside its hop bends. */
  readonly burrSpreadBendSquares: number;
  /** How big it is as it hops, as a scale. */
  readonly burrSpreadScale: number;
  /** How small the fuzzball it lands on squashes, as a scale. */
  readonly burrLandScale: number;
  /** How long that takes. */
  readonly burrLandSquashMs: number;
  /** How long the fuzzball takes to spring back. */
  readonly burrLandBackMs: number;
  /** How long the board waits for a burr's spread before it goes on. */
  readonly burrSpreadHoldMs: number;
}

/** The sketch's goal-flight, cheer, and element-event feel numbers. */
export const ELEMENTS_FEEL: ElementsFeel = {
  flightAfterMs: 40,
  flightsInTurn: 6,
  flightScale: 0.9,
  flightLift: 0.4,
  flightShrink: 0.45,
  flightBendSpread: 2.4,
  unflownCountMs: 200,
  cheerAfterMs: 90,
  cheerSquareGapMs: 22,
  cheerStretch: 0.07,
  cheerNarrow: 0.04,
  cheerUpMs: 90,
  cheerDownMs: 220,
  cheerHappyMs: 420,
  dustPuffMs: 320,
  pileSpread: 1.07,
  pileSpreadMs: 320,
  pileWobble: 0.5,
  pileWobbleMs: 200,
  cushionAsideSpeed: 1.2,
  cushionAsideSpread: 0.8,
  cushionRiseSpeed: 3.3,
  cushionSpin: 2,
  cushionSpinSpread: 2,
  cushionPlumpMs: 180,
  cushionMostHeight: 46,
  cushionShrink: 0.2,
  cushionTuftPower: 0.85,
  lastLayerTuftPower: 1.3,
  lastLayerRingSquares: 0.85,
  buttonAsideSpeed: 0.5,
  buttonAsideSpread: 0.9,
  buttonRiseSpeed: 4.4,
  buttonMs: 640,
  thrownGravity: 9,
  looseBitFade: 1.8,
  cageBits: 5,
  cageBitGapSquares: 0.16,
  cageBitAside: 0.9,
  cageBitRise: 2.2,
  cageBitRiseSpread: 1,
  cageBitSpin: 5,
  cageBitMs: 560,
  yipAfterMs: 140,
  freedUpMs: 110,
  freedStretch: 1.25,
  freedNarrow: 0.85,
  freedDownMs: 260,
  freedHappyMs: 500,
  ruffledWobble: 0.6,
  ruffledMs: 300,
  bedAfterMs: 20,
  bedMs: 520,
  bedSinkSquares: 1.3,
  bedScale: 0.8,
  bedGapMs: 300,
  hopShedLeadMs: 70,
  burrInBunchTufts: 6,
  burrOffTufts: 7,
  burrOffHappyMs: 400,
  burrSpreadMs: 240,
  burrSpreadBendSquares: 0.5,
  burrSpreadScale: 0.5,
  burrLandScale: 0.86,
  burrLandSquashMs: 80,
  burrLandBackMs: 220,
  burrSpreadHoldMs: 320,
};
