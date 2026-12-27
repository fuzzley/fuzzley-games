import type { WokenBy } from "../field/events";
import type { Field } from "../field/field";
import { pointsAt, wakeFor } from "../field/points";
import { takeOut } from "../field/take_out";
import { KINDS } from "../flocks/kinds";
import type { Flock, Sleeper } from "./flock";

/** Wakes a sleeper of the flock, which leaves it, for its height's points some times over. */
export function wakeSleeper(
  field: Field,
  flock: Flock,
  sleeper: Sleeper,
  times: number,
  by: WokenBy,
): void {
  const { kind, y } = sleeper;
  takeOut(flock.sleepers, sleeper);
  const points = pointsAt(y, field.tuning) * KINDS[kind].worth * times;
  wakeFor(field, sleeper, kind, points, by);
}

/**
 * Sends a spark into a sleeper of the flock, which wakes at the last it
 * takes and stirs at any before.
 *
 * One that static is on its way to is left for the static to wake, so a jolt
 * wakes as many as it said it would.
 */
export function sparkInto(field: Field, flock: Flock, sleeper: Sleeper): void {
  if (sleeper.staticIn >= 0) return;
  sleeper.sparks -= 1;
  if (sleeper.sparks > 0) {
    sleeper.stirring = true;
    field.events.addSleeper("stir", sleeper, sleeper.kind);
  } else {
    wakeSleeper(field, flock, sleeper, 1, "spark");
  }
}
