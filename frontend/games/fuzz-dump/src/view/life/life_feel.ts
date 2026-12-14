/** Describes the numbers of the fuzzballs' life (C9): how they look about, stand, worry, doze and blink as the game goes on. */
export interface LifeFeel {
  /** How far the clump in play glances the way it moves, as a share of the farthest its eyes look. */
  readonly glance: number;
  /** How long a glance lasts after a move, in milliseconds. */
  readonly glanceMs: number;
  /** How much taller a fuzzball the clump will land on stands, as a share of its height. */
  readonly tellStretch: number;
  /** How far such a fuzzball bobs, in squares: from its square up twice this far and back. */
  readonly tellBob: number;
  /** How long its bob takes to turn through a radian, in milliseconds, so a bob takes 2π times this. */
  readonly tellBobRadianMs: number;
  /** How many of the pile's top rows worry while it stands near the rim. */
  readonly worriedRows: number;
  /** How far a worried fuzzball looks up, as a share of the farthest its eyes look. */
  readonly worryLook: number;
  /** How many others a fuzzball must be under, straight above it, to doze. */
  readonly dozeUnder: number;
  /** How long a fuzzball under them stays awake before it dozes, in milliseconds. */
  readonly dozeAfterMs: number;
  /** How long after a shake its fuzzballs wake, as it settles, in milliseconds. */
  readonly shakeSettlesMs: number;
  /** How long after it lands, with its clump or at the end of a fall, a fuzzball blinks, in milliseconds. */
  readonly landingBlinkMs: number;
}

/**
 * Returns the life's numbers as the player sets motion: themselves where
 * they welcome it, and with Less motion where not, in which a fuzzball the
 * clump will land on neither stands taller nor bobs, so numbers tuned while
 * playing keep either way.
 */
export function lifeFor(life: LifeFeel, welcomesMotion: boolean): LifeFeel {
  return welcomesMotion ? life : { ...life, tellStretch: 0, tellBob: 0 };
}

/** The numbers of the fuzzballs' life, as the design and its sketch pin them. */
export const PINNED_LIFE_FEEL: LifeFeel = {
  glance: 0.7,
  glanceMs: 220,
  tellStretch: 0.12,
  tellBob: 0.04,
  tellBobRadianMs: 130,
  worriedRows: 2,
  worryLook: 0.6,
  dozeUnder: 2,
  dozeAfterMs: 18000,
  shakeSettlesMs: 4000,
  landingBlinkMs: 40,
};
