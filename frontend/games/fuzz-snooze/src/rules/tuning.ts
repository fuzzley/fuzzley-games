/**
 * Describes every number the rules reckon with, but for the sky's and the
 * rug's size, a step's length and what tells one kind of sleeper, one sway or
 * one flock from another.
 *
 * Lengths are in widths, 1 the distance between two neighbors in a flock, and
 * a height is measured up from the rug's foot. A speed is in widths a second.
 * A time ends its name in `Ms` and is in milliseconds: the rules count one in
 * whole steps, rounded once, after all that shortens or lengthens it, but
 * {@link landMsPerSpark}, which only gives a speed. Every number is above 0, a
 * count and a wave are whole, and a share is at most 1.
 *
 * Where a number says it goes at the pace, a slower {@link pace} slows it: a
 * speed is multiplied by the pace, and a time divided by it, as a flock's own
 * time to sway there and back is. Every other number is the same at any pace.
 *
 * A function that reckons with one is handed this record, so the debug menu
 * can tune a game in play.
 */
export interface Tuning {
  /** How fast the sleepers do what they do, against 1, the pace at Normal. */
  readonly pace: number;

  // You.

  /** How fast you slide. */
  readonly slideSpeed: number;
  /** How long you slide to fill your static from nothing. */
  readonly staticMs: number;
  /** The share of a full step's slide you must pass for the step to build static, under 1. */
  readonly staticSlideShare: number;
  /** How long a yawn or a bump leaves you drowsy. */
  readonly drowsyMs: number;
  /** The share of your slide you keep while drowsy. */
  readonly drowsySlide: number;
  /** The share of your static you lose as you turn drowsy. */
  readonly drowsyLoss: number;
  /** How long you are wide awake after you were drowsy, when nothing makes you drowsy. */
  readonly wideMs: number;
  /** How long you push a napper, a sleeper on the rug, to wake it. */
  readonly pushMs: number;
  /** How near to touching a napper you must be, sliding at it, to push it. */
  readonly pushWithin: number;

  // Your sparks.

  /** How fast a spark climbs, from the rug's top. */
  readonly sparkSpeed: number;
  /** The least time between two sparks. */
  readonly sparkEveryMs: number;
  /** The most sparks in the air at once. */
  readonly sparksUp: number;
  /** How near a spark's middle comes to a sleeper's, in the flock or falling, before it reaches it. */
  readonly wakeReach: number;
  /** How near a spark's middle comes to a yawn's before it pops it. */
  readonly popReach: number;
  /** The height past which a spark that met nothing is gone, over the sky's top. */
  readonly sparkGoneY: number;

  // Your jolt.

  /** How far to each side of you a jolt finds the first sleeper of the flock above you, the yawns and the tumblers. */
  readonly joltReach: number;
  /** How far apart the middles of two of a kind may be for static to run from one to the other. */
  readonly touchReach: number;
  /** How long static takes from one sleeper to the next. */
  readonly joltStepMs: number;

  // A flock.

  /** The height a flock's bottom row comes in at, over the sky's top. It sways from then on. */
  readonly enterY: number;
  /** How fast a flock comes in. */
  readonly enterSpeed: number;
  /** The height, under {@link enterY}, at which a flock's bottom row has come in, and starts to sink. Only from then are its yawns and its tumblers counted down to. */
  readonly startY: number;
  /** The height, under {@link startY}, at which a flock's lowest sleeper has landed, which ends the game. */
  readonly landY: number;
  /** How near to landing a flock's lowest sleeper comes for the flock to be low. */
  readonly lowWithin: number;
  /** How long the first wave's flock takes to sink from {@link startY} to {@link landY} for each spark that it takes to wake it whole and each of {@link landSpareSparks}, at the pace. */
  readonly landMsPerSpark: number;
  /** How many sparks' worth of that time every flock has on top. */
  readonly landSpareSparks: number;
  /** The share of the wave before's time for each spark that each wave has, from wave 2. */
  readonly landShrink: number;
  /** The wave after which that time shrinks no more. */
  readonly landLastWave: number;
  /** How much faster a flock sinks for each sinker asleep in it, as a share of its own sinking. */
  readonly sinkerBoost: number;
  /** How long the sky is empty between a wave cleared and the next flock. */
  readonly waveGapMs: number;

  // How much sooner yawns and tumblers come as the waves go by.

  /** The share of the wave before's wait each wave has, between two yawns and between two tumblers. */
  readonly hurryShrink: number;
  /** The least share of the first waits any wave has. */
  readonly hurryLeast: number;
  /** The wave after which they come no sooner. */
  readonly hurryLastWave: number;

  // Yawns.

  /** The last wave whose yawners wait {@link yawnLeastMs} to {@link yawnMostMs} between two yawns; each later wave's wait less. */
  readonly yawnFromWave: number;
  /** The least a yawner waits between two yawns, at the pace. */
  readonly yawnLeastMs: number;
  /** The most a yawner waits between two yawns, no less than {@link yawnLeastMs}, at the pace. */
  readonly yawnMostMs: number;
  /** The least a yawner waits for its first yawn, at the pace, on top of which up to {@link yawnMostMs} is drawn: the same at every wave. */
  readonly firstYawnMs: number;
  /** How long a yawner stretches before its yawn goes, at the pace: the same at every wave. */
  readonly yawnTellMs: number;
  /** The most yawns in the air at once, the promised ones counted, before the waves add to it. */
  readonly yawnsUp: number;
  /** How many waves add one more: the wave that is this many, twice this many and so on. */
  readonly yawnsUpEveryWaves: number;
  /** The most yawns in the air at once at any wave, no less than {@link yawnsUp}. */
  readonly yawnsUpMost: number;
  /** How far under its yawner's middle a yawn sets out. */
  readonly yawnStartsBelow: number;
  /** How fast a yawn drifts down before the waves speed it, at the pace. */
  readonly yawnSpeed: number;
  /** How much faster a yawn drifts for each wave so far, the first and this one counted, as a share of {@link yawnSpeed}. */
  readonly yawnSpeedPerWave: number;
  /** The wave after which yawns drift no faster. */
  readonly yawnSpeedLastWave: number;
  /** How far to each side a yawn sways as it drifts. */
  readonly yawnSway: number;
  /** How long a yawn takes to sway there and back. */
  readonly yawnSwayMs: number;
  /** The height under which a yawn may reach you. */
  readonly yawnReachY: number;
  /** How near to you, across, a yawn that low must be to reach you. */
  readonly yawnReach: number;
  /** The height, under {@link yawnReachY}, under which a yawn that missed you is gone. */
  readonly yawnGoneY: number;

  // Tumblers.

  /** The last wave whose tumblers wait {@link tumbleEveryMs}; each later wave's wait less. */
  readonly tumbleFromWave: number;
  /** How long goes by between two tumblers starting to rock, at the pace. */
  readonly tumbleEveryMs: number;
  /** The share of that time, as the wave has it, a flock's first tumbler waits. */
  readonly firstTumbleShare: number;
  /** How long a sleeper rocks before it rolls out, at the pace: the same at every wave. */
  readonly tumbleTellMs: number;
  /** How fast a tumbler falls before the waves speed it, at the pace. */
  readonly tumbleSpeed: number;
  /** How much faster a tumbler falls for each wave so far, the first and this one counted, as a share of {@link tumbleSpeed}. */
  readonly tumbleSpeedPerWave: number;
  /** The wave after which tumblers fall no faster. */
  readonly tumbleSpeedLastWave: number;
  /** How far to the side a tumbler's fall swings on its way. */
  readonly tumbleSwing: number;
  /** How near to you, across, a tumbler must come down to bump you. */
  readonly bumpReach: number;
  /** How far apart the places are that a tumbler tries on the rug, each way from where it came down. */
  readonly landingPlaceEvery: number;
  /** How many sleepers a flock has left when its last ones roll out one after another, whatever their kind. */
  readonly lastFew: number;
  /** How long goes by between two of the last ones starting to rock, at the pace: the same at every wave. */
  readonly lastGapMs: number;

  // Points.

  /** What waking a sleeper of the flock is worth in the lowest band; the second band is worth twice this, the third three times, and so on. */
  readonly bandPoints: number;
  /** How tall a band is, the lowest starting at {@link landY}. */
  readonly bandHeight: number;
  /** How many bands there are, the top one reaching up from there. */
  readonly bands: number;
  /** How many times over a jolt scores a sleeper of the flock or a tumbler. */
  readonly joltTimes: number;
  /** What waking a tumbler as it falls is worth. */
  readonly tumblerPoints: number;
  /** What waking a napper is worth, by a push or a jolt alike. */
  readonly napperPoints: number;
  /** What clearing a wave is worth, times the wave. */
  readonly wavePoints: number;
}

/** The numbers the design settled on, at Normal's pace. */
export const PINNED_TUNING: Tuning = {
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
};
