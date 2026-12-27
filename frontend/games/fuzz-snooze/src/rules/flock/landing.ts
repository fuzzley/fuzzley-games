import type { Field } from "../field/field";
import type { Flock } from "./flock";

/** Ends the game once the flock's lowest sleeper has come down to where it lands, and says so, once, when it is near to that. */
export function landFlock(field: Field, flock: Flock): void {
  const { landY, lowWithin } = field.tuning;
  const lowest = Math.min(...flock.sleepers.map(({ y }) => y));
  if (!flock.low && lowest < landY + lowWithin) {
    flock.low = true;
    field.events.add("low", 0);
  }
  if (lowest > landY) return;
  field.over = true;
  field.events.add("over", field.score);
}
