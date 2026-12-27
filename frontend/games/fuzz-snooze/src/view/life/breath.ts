import { hashShareOf } from "@fz/core/random";
import type { Moment } from "./moment";

/** Salts the draw of where in its breath a fuzzball starts. */
const BREATH_SALT = 0x62726561;

/**
 * Returns how far a sleeping fuzzball's breath has gone at a moment, as a
 * share of its size, taken off its width and added to its height: from 0 to
 * the feel's `breath`, back past 0 to as much the other way, on a beat its
 * id sets, so no two keep step.
 */
export function breathOf(id: number, { playMs, feel }: Moment): number {
  const beat = playMs / feel.breathMs + hashShareOf(id, BREATH_SALT, 0, 0);
  return feel.breath * Math.sin(2 * Math.PI * beat);
}
