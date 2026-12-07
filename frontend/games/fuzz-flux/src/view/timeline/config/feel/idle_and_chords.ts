// Idle board life, hint hops, first-move hand keyframes, and bunch chord
// timing and voice balance.

/** Describes idle board life, hint, first-move hand, and bunch-chord feel numbers. */
export interface IdleAndChordsFeel {
  /** How long a puffer's breath takes to turn a radian. */
  readonly pufferBreathRadianMs: number;
  /** How far a puffer's ruff swells and shrinks each way as it breathes, as a share of its size. */
  readonly pufferBreath: number;
  /** How long a wisp's sway takes to turn a radian. */
  readonly wispSwayRadianMs: number;
  /** How far a wisp's seed-head sways each way, in radians. */
  readonly wispSway: number;
  /** How long the frizzball's static stands before it crackles a step round. */
  readonly staticStepMs: number;
  /** How far round each step turns it, in radians. */
  readonly staticStep: number;
  /** How many steps round it crackles before it starts again. */
  readonly staticSteps: number;
  /** How long the hint's two fuzzballs look at each other. */
  readonly hintLookMs: number;
  /** How long each of their hops takes to stretch them up. */
  readonly hintUpMs: number;
  /** How tall each hop stretches them, as a scale. */
  readonly hintStretch: number;
  /** How narrow, as a scale. */
  readonly hintNarrow: number;
  /** How long each takes to spring back. */
  readonly hintDownMs: number;
  /** How far apart their hops start. */
  readonly hintHopGapMs: number;
  /** How long the hand takes to show a level's first move once, which it shows again and again until the move is made. */
  readonly handLoopMs: number;
  /** How far through its loop it starts to show on the first fuzzball, shrinking from `handScale` to its size. */
  readonly handShowsFrom: number;
  /** How far through its loop, wholly shown, it starts to slide to the second. */
  readonly handSlidesFrom: number;
  /** How far through its loop it reaches the second. */
  readonly handSlidesTo: number;
  /** How far through its loop it starts to fade away, growing to `handScale`. */
  readonly handGoesFrom: number;
  /** How big it is as it shows and as it goes, as a scale. */
  readonly handScale: number;
  /** How opaque it is once wholly shown, 1 for not at all see-through. */
  readonly handOpacity: number;
  /** How long after the one before each note of a bunch's chord plays. */
  readonly chordGapMs: number;
  /** How loud the chord's second note plays, as a share of its first. */
  readonly chordSecondVolume: number;
  /** How loud the chord's third note plays, as a share of its first. */
  readonly chordThirdVolume: number;
}

/** The sketch's idle board life, hint, first-move hand, and bunch-chord feel numbers. */
export const IDLE_AND_CHORDS_FEEL: IdleAndChordsFeel = {
  pufferBreathRadianMs: 380,
  pufferBreath: 0.045,
  wispSwayRadianMs: 420,
  wispSway: 0.07,
  staticStepMs: 110,
  staticStep: 0.52,
  staticSteps: 6,
  hintLookMs: 900,
  hintUpMs: 90,
  hintStretch: 1.16,
  hintNarrow: 0.9,
  hintDownMs: 170,
  hintHopGapMs: 260,
  handLoopMs: 1500,
  handShowsFrom: 0.15,
  handSlidesFrom: 0.25,
  handSlidesTo: 0.6,
  handGoesFrom: 0.75,
  handScale: 1.15,
  handOpacity: 0.9,
  chordGapMs: 22,
  chordSecondVolume: 0.6,
  chordThirdVolume: 0.5,
};
