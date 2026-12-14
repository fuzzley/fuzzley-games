// How a flourish that changes a thing's size or place moves over its time,
// each from 0 as it starts to 1 once it is over, but a shake, which moves by
// its milliseconds; how often a cue may blink; and when a thing with an id,
// such as a fuzzball, blinks. A flourish that only fades moves by
// `math.ts`'s `fadeAlpha()`, and one that eases out with no curve of its own
// by its `easeOutCubic()`.

import { easeOutCubic, lerp } from "./math";
import { hashShareOf } from "./random";

/**
 * How far the overshooting ease swings past its end and back: the usual
 * "back" ease's constant, which overshoots by a tenth of the way.
 */
export const OVERSHOOT = 1.70158;

/** How far a thing struck swells as the blow lands, as a share of its size. */
export const SWELL = 0.14;

/** How large a look starts as it flares in, as a share of its size. */
export const FLARE_FROM = 0.4;

/** How wide a ring starts, as a share of its widest. */
export const RING_FROM = 0.25;

/**
 * How many times a second a shake swings a thing across and up, two rates
 * that never keep step, so it shakes rather than circles.
 */
export const SHAKE_RATES = { x: 23, y: 17 } as const;

/**
 * Returns how far something that overshoots has gone, a share through its
 * time: fast, past its end, then back to settle there.
 */
export function easeOutBack(done: number): number {
  const left = done - 1;
  return 1 + (OVERSHOOT + 1) * left * left * left + OVERSHOOT * left * left;
}

/**
 * Returns the scale of a thing struck that holds, a share through its
 * swell: swollen as the blow lands, then settling to its size, a little
 * under it first, as a thing with give does.
 */
export function swellScale(done: number): number {
  return lerp(1 + SWELL, 1, easeOutBack(done));
}

/** Returns the scale of a look flaring in, a share through its flare: growing in, past its size, then settling. */
export function flareScale(done: number): number {
  return lerp(FLARE_FROM, 1, easeOutBack(done));
}

/** Returns the scale of a ring, a share through its spreading: fast, then slowing. */
export function ringScale(done: number): number {
  return lerp(RING_FROM, 1, easeOutCubic(done));
}

/** Describes how far a shake moves a thing from where it rests. */
export interface Shift {
  x: number;
  y: number;
}

/**
 * Writes how far a shake moves a thing from where it rests into a record
 * and returns it, a time after the shake starts, in milliseconds: `most`
 * each way as it starts, times what its `fade` leaves of it a share
 * through its `lengthMs`, then none.
 */
export function shakeOf(
  sinceMs: number,
  lengthMs: number,
  most: number,
  fade: (done: number) => number,
  into: Shift,
): Shift {
  into.x = 0;
  into.y = 0;
  const done = sinceMs / lengthMs;
  if (!(done >= 0 && done < 1)) return into;
  const far = most * fade(done);
  const seconds = sinceMs / 1000;
  into.x = far * Math.sin(2 * Math.PI * SHAKE_RATES.x * seconds);
  into.y = far * Math.sin(2 * Math.PI * SHAKE_RATES.y * seconds);
  return into;
}

/** How fast a wobble dies away: the power of e it loses over its whole time, beside its straight fall to 0 at its end. */
const WOBBLE_DAMPING = 4.5;

/** How fast a settle's swing past its end dies away: the power of e it loses over its whole time. */
const SETTLE_DAMPING = 5.5;

/**
 * Returns how far a wobble swings, as a share of its size, a share through
 * its time: from 0, out one way and back past 0, `swings` times over its
 * time, dying away to rest at 0 by its end, as a soft thing does after it
 * lands. It is 0 before it starts and once it is over.
 */
export function wobbleAt(done: number, swings: number): number {
  if (done <= 0 || done >= 1) return 0;
  return (
    Math.exp(-WOBBLE_DAMPING * done) *
    Math.sin(2 * Math.PI * swings * done) *
    (1 - done)
  );
}

/**
 * Returns how far a settle has gone, as a share of its way, a share through
 * its time: from 0, past 1 and back, `swings` times over its time, dying
 * away toward 1, as a thing with give does as it comes to rest. It is 0
 * before it starts and 1 once it is over.
 *
 * It reaches 1 at its end without a step only where it swings an odd
 * number of quarters, such as 1.25; at any other count it steps onto 1
 * there, by up to about 0.004.
 */
export function settleAt(done: number, swings: number): number {
  if (done <= 0) return 0;
  if (done >= 1) return 1;
  return (
    1 - Math.exp(-SETTLE_DAMPING * done) * Math.cos(2 * Math.PI * swings * done)
  );
}

/**
 * The most times a second a cue may blink, since a flash more often than
 * three times a second can bring on a seizure.
 */
export const MOST_BLINKS_A_SECOND = 3;

/**
 * Returns whether a blinking cue, such as a warning, shows a time into its
 * blinking: for the first half of each period, so it shows as it starts.
 * It throws a `RangeError` for a period that would blink it more than
 * {@link MOST_BLINKS_A_SECOND} times a second.
 */
export function blinkShows(elapsedMs: number, periodMs: number): boolean {
  // Asked this way round, so a period that is NaN is refused too.
  if (!(periodMs * MOST_BLINKS_A_SECOND >= 1000)) {
    throw new RangeError(
      `A cue blinks ${String(MOST_BLINKS_A_SECOND)} times a second at the most, over a period of 1000 / ${String(MOST_BLINKS_A_SECOND)} ms or more, not ${String(periodMs)} ms.`,
    );
  }
  return elapsedMs % periodMs < periodMs / 2;
}

/** Describes how a thing blinks, in milliseconds: how long each blink lasts, and the least and most time from one blink's start to the next's. */
export interface BlinkTiming {
  readonly blinkMs: number;
  readonly blinkLeastMs: number;
  readonly blinkMostMs: number;
}

/** What each draw a thing's blinks take from `hashShareOf()` is for, as its third number. */
const BLINK_DRAWS = {
  /** Where its stretches of time start, apart from every other thing's. */
  start: 0,
  /** When in a stretch it blinks. */
  moment: 1,
} as const satisfies Readonly<Record<string, number>>;

/**
 * Returns whether a thing with an id, such as a fuzzball, is in one of its
 * blinks at a moment, in milliseconds: its blink in the stretch of its own
 * time the moment falls in, or one run on from the stretch before. Its id
 * and the time choose each blink's moment through `hashShareOf()`, so it
 * blinks alike at a moment on every run, and no two ids keep step.
 *
 * Each stretch lasts halfway between the least and most times between
 * blinks, and its blink comes within half their difference of its start, so
 * two blinks in turn lie from that least to that most apart. For times of 0
 * or more, the blink of the stretch before so starts by the moment's
 * stretch and ends no sooner than any earlier one, however long a blink
 * lasts, and none further back need be asked. A least past the most blinks
 * as the two swapped would.
 */
export function isMidBlink(
  id: number,
  ms: number,
  timing: BlinkTiming,
): boolean {
  const stretchMs = blinkStretchMs(timing);
  const sinceMs = ms + blinkShare(id, 0, BLINK_DRAWS.start) * stretchMs;
  const stretch = Math.floor(sinceMs / stretchMs);
  return (
    shutBy(id, stretch, sinceMs, timing) ||
    shutBy(id, stretch - 1, sinceMs, timing)
  );
}

/** Returns whether a thing is in a blink, a time into its own time, by its blink in a stretch of it. */
function shutBy(
  id: number,
  stretch: number,
  sinceMs: number,
  timing: BlinkTiming,
): boolean {
  const spreadMs = Math.abs(timing.blinkMostMs - timing.blinkLeastMs) / 2;
  const blinkMs =
    stretch * blinkStretchMs(timing) +
    blinkShare(id, stretch, BLINK_DRAWS.moment) * spreadMs;
  return sinceMs >= blinkMs && sinceMs < blinkMs + timing.blinkMs;
}

/** Returns how long each stretch of a thing's time lasts, in which it blinks once. */
function blinkStretchMs(timing: BlinkTiming): number {
  return (timing.blinkLeastMs + timing.blinkMostMs) / 2;
}

/** Returns a share from 0 up to 1 for a thing, a stretch of its time and what the draw is for, the same every time. */
function blinkShare(id: number, stretch: number, draw: number): number {
  return hashShareOf(id, stretch, draw, 0);
}
