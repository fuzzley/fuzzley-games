// Arithmetic that comes out the same, bit for bit, in every engine, where the
// language's own functions leave the last digit to the engine.

import type { Place } from "./field/moving";

/** A whole turn, in radians. */
const TURN = 6.283185307179586;

/** The highest power of the angle that {@link sineOf} sums. */
const HIGHEST_POWER = 17;

/** Returns the sine of an angle counted in whole turns, within 5e-14 of `Math.sin()`'s. */
export function sineOf(turns: number): number {
  // The angle's place in its turn, from half a turn back to half a turn on,
  // folded to the quarter turn whose sine is the same.
  let part = turns - Math.floor(turns + 0.5);
  if (part > 0.25) part = 0.5 - part;
  else if (part < -0.25) part = -0.5 - part;
  const angle = part * TURN;
  const squared = angle * angle;
  let sum = 1;
  for (let power = HIGHEST_POWER; power > 1; power -= 2) {
    sum = 1 - (squared * sum) / (power * (power - 1));
  }
  return angle * sum;
}

/** Returns a number raised to a whole power, by multiplying it over and over. */
export function powerOf(base: number, power: number): number {
  let product = 1;
  for (let times = 0; times < power; times++) product *= base;
  return product;
}

/** Returns whether two places are no farther apart than a reach. */
export function within(
  one: Readonly<Place>,
  other: Readonly<Place>,
  reach: number,
): boolean {
  const across = one.x - other.x;
  const up = one.y - other.y;
  return across * across + up * up <= reach * reach;
}
