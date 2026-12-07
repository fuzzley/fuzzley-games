// Shake amplitudes and decay, effect caps, Less motion overrides, idle
// thresholds, move pacing, encore scaling, chord rungs, and sound debounce gaps.

/** Describes shake, cap, Less motion, pace, encore, chord-threshold, and sound-gap feel numbers. */
export interface LimitsAndPaceFeel {
  /** How much the board shakes as a special is made. */
  readonly shakeMadePx: number;
  /** How much it shakes as a frizzball is made. */
  readonly shakeFrizzballMadePx: number;
  /** How much it shakes as a dasher goes off. */
  readonly shakeDasherPx: number;
  /** How much it shakes as a puffer goes off. */
  readonly shakePufferPx: number;
  /** How much it shakes as a frizzball goes off. */
  readonly shakeFrizzballPx: number;
  /** How much it shakes as two dashers go off together. */
  readonly shakeTwoDashersPx: number;
  /** How much it shakes as a frizzball goes off with another special. */
  readonly shakeFrizzballAndSpecialPx: number;
  /** How much it shakes as a dasher goes off with a puffer. */
  readonly shakeDasherAndPufferPx: number;
  /** How much it shakes as two puffers go off together. */
  readonly shakeTwoPuffersPx: number;
  /** How much it shakes as two frizzballs go off together. */
  readonly shakeTwoFrizzballsPx: number;
  /** How long a shake takes to halve. */
  readonly shakeHalfLifeMs: number;
  /** How small a shake stops at. */
  readonly shakeStopPx: number;
  /** The most loose bits on the board at once. */
  readonly mostLooseBits: number;
  /** How much of the fluff flies with Less motion on. */
  readonly lessMotionFluff: number;
  /** How long a brick's knocked cushion takes to fade where it lies, with Less motion on. */
  readonly lessMotionCushionMs: number;
  /** How long the pile takes to take its new shape, with Less motion on. */
  readonly lessMotionPileMs: number;
  /** The least time between a fuzzball's blinks. */
  readonly blinkLeastMs: number;
  /** The most time between them. */
  readonly blinkMostMs: number;
  /** How long the board waits with no move before it hints. */
  readonly hintWaitMs: number;
  /** How many times the hint's two fuzzballs hop. */
  readonly hintHops: number;
  /** How few moves left turn the count to the warning color, as the low sound plays once. */
  readonly lowMovesLeft: number;
  /** How far a swipe goes, along its longer way, before it is read as one. */
  readonly swipeSquares: number;
  /** How many times as fast as Normal the Fast speed plays a move. */
  readonly fastPace: number;
  /** How many times as fast, on top of the speed chosen, a tap plays the rest of the encore and the level's end. */
  readonly hurriedPace: number;
  /** The share of the spare move before's time that each later spare move of the encore takes. */
  readonly encoreSpareShare: number;
  /** The quickest a later spare move plays, of the first's time. */
  readonly encoreQuickest: number;
  /** How many rungs up the ladder each note of a bunch's chord plays above the one before. */
  readonly chordRungs: number;
  /** The least bunch whose chord plays a second note. */
  readonly chordSecondFrom: number;
  /** The least bunch whose chord plays a third note. */
  readonly chordThirdFrom: number;
  /** The least time between two starts of a fuzzball's bubble as it leaves, a cue sooner after the last dropped, as each gap below drops its sound's. */
  readonly popSoundGapMs: number;
  /** The least time between two landings' sounds. */
  readonly landSoundGapMs: number;
  /** The least time between two dashers' sounds. */
  readonly dashSoundGapMs: number;
  /** The least time between two puffers' sounds. */
  readonly puffSoundGapMs: number;
  /** The least time between two sounds of a brick losing a layer, by its layers left. */
  readonly knockSoundGapMs: number;
  /** The least time between two sounds of a brick's last layer bursting. */
  readonly breakSoundGapMs: number;
  /** The least time between two sounds of a square dusted. */
  readonly dustSoundGapMs: number;
  /** The least time between two sounds of a burr brushed off. */
  readonly burrOffSoundGapMs: number;
  /** The least time between two ticks of a fuzzball counted. */
  readonly tickSoundGapMs: number;
  /** The least time between two sounds of a goal met. */
  readonly goalSoundGapMs: number;
}

/** The design's shake, cap, Less motion, pace, encore, chord-threshold, and sound-gap feel numbers. */
export const LIMITS_AND_PACE_FEEL: LimitsAndPaceFeel = {
  shakeMadePx: 2.5,
  shakeFrizzballMadePx: 5,
  shakeDasherPx: 3,
  shakePufferPx: 6,
  shakeFrizzballPx: 6,
  shakeTwoDashersPx: 4,
  shakeFrizzballAndSpecialPx: 4,
  shakeDasherAndPufferPx: 7,
  shakeTwoPuffersPx: 10,
  shakeTwoFrizzballsPx: 10,
  shakeHalfLifeMs: 77,
  shakeStopPx: 0.05,
  mostLooseBits: 420,
  lessMotionFluff: 0.25,
  lessMotionCushionMs: 260,
  lessMotionPileMs: 180,
  blinkLeastMs: 3000,
  blinkMostMs: 8000,
  hintWaitMs: 7000,
  hintHops: 2,
  lowMovesLeft: 5,
  swipeSquares: 0.4,
  fastPace: 1.6,
  hurriedPace: 4,
  encoreSpareShare: 0.5,
  encoreQuickest: 0.15,
  chordRungs: 2,
  chordSecondFrom: 4,
  chordThirdFrom: 5,
  popSoundGapMs: 10,
  landSoundGapMs: 60,
  dashSoundGapMs: 60,
  puffSoundGapMs: 80,
  knockSoundGapMs: 30,
  breakSoundGapMs: 30,
  dustSoundGapMs: 40,
  burrOffSoundGapMs: 30,
  tickSoundGapMs: 30,
  goalSoundGapMs: 200,
};
