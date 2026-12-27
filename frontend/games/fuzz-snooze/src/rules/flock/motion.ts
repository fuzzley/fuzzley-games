import type { Place } from "../field/moving";
import { SKY_WIDTH } from "../field/sky";
import { SWAYS } from "../flocks/flocks";
import { sineOf } from "../exact";
import { STEP_S } from "../stepper";
import type { Tuning } from "../tuning";
import type { Flock, FlockPlace } from "./flock";

/** Returns where a place in a flock is on the sky, whether or not its sleeper is still there. */
export function placeIn(
  flock: Readonly<Flock>,
  { column, row }: FlockPlace,
): Place {
  const { columns, swayWidth, steps, swaySteps } = flock;
  const behind = SWAYS[flock.sway].lag * row;
  return {
    x:
      SKY_WIDTH / 2 +
      (column - (columns - 1) / 2) +
      swayWidth * sineOf(steps / swaySteps - behind),
    y: flock.y + row,
  };
}

/** Moves each of a flock's sleepers to its place on the sky. */
export function placeSleepers(flock: Flock): void {
  for (const sleeper of flock.sleepers) {
    const { x, y } = placeIn(flock, sleeper);
    sleeper.x = x;
    sleeper.y = y;
  }
}

/**
 * Moves a flock on by a step: in from over the sky, and from the step after
 * it has come in, down toward your rug, swaying all the while.
 *
 * How many are left in it never changes how fast it sinks, but for its
 * sinkers.
 */
export function moveFlock(flock: Flock, tuning: Tuning): void {
  flock.steps += 1;
  if (flock.coming) {
    flock.y = Math.max(tuning.startY, flock.y - tuning.enterSpeed * STEP_S);
    flock.coming = flock.y > tuning.startY;
  } else {
    flock.y -= sinkSpeedOf(flock, tuning) * STEP_S;
  }
  placeSleepers(flock);
}

/** Returns how fast a flock sinks now, in widths a second, each sinker asleep in it speeding it. */
function sinkSpeedOf(flock: Readonly<Flock>, tuning: Tuning): number {
  const sinkers = flock.sleepers.filter(({ kind }) => kind === "sinker");
  return flock.sinkSpeed * (1 + tuning.sinkerBoost * sinkers.length);
}
