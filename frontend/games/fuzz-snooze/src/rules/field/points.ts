import { clamp } from "@fz/core/math";
import type { SleeperKind } from "../flocks/kinds";
import type { Tuning } from "../tuning";
import type { WokenBy } from "./events";
import type { Field } from "./field";
import type { Place } from "./moving";

/** Returns what waking a sleeper of the flock at a height is worth, before its kind or a jolt doubles it: more in each band over the lowest. */
export function pointsAt(y: number, tuning: Tuning): number {
  const band = 1 + Math.floor((y - tuning.landY) / tuning.bandHeight);
  return tuning.bandPoints * clamp(band, 1, tuning.bands);
}

/** Scores a sleeper woken at a place, counts it and says so, once whoever wakes it has taken it off the field. */
export function wakeFor(
  field: Field,
  at: Readonly<Place>,
  kind: SleeperKind,
  points: number,
  by: WokenBy,
): void {
  field.score += points;
  field.tally.woken += 1;
  field.events.addWake(at, kind, points, by);
}
