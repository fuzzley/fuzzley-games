import type { Tuning } from "../../rules/tuning";
import type { FieldFrame } from "../board/frame";
import type { Feel } from "../feel";

/** Describes the moment a frame draws, by which each fuzzball's life goes. */
export interface Moment {
  /** How long the game has played, in milliseconds. */
  playMs: number;
  /**
   * How far from where the last step found each thing to where it left it,
   * from 0 to 1: 1 while the field waits or is over, when nothing steps.
   */
  share: number;
  feel: Feel;
  /** The numbers the field plays by, which say how long its tells last. */
  tuning: Tuning;
}

/** Returns the moment a frame draws of the field, by a feel, written over the last frame's where there is one, so only the first makes a record. */
export function momentOf(
  { field, alpha, playMs }: FieldFrame,
  feel: Feel,
  last: Moment | null,
): Moment {
  const share = field.waiting || field.over ? 1 : alpha;
  const { tuning } = field;
  if (last === null) return { playMs, share, feel, tuning };
  last.playMs = playMs;
  last.share = share;
  last.feel = feel;
  last.tuning = tuning;
  return last;
}

/** Returns where a count of steps that goes up by 1 a step stands at a moment, between what it was before the last step and what it is. */
export function countedUp(steps: number, { share }: Moment): number {
  return Math.max(0, steps - 1 + share);
}

/** Returns where a count of steps that goes down by 1 a step stands at a moment, between what it was before the last step and what it is. */
export function countedDown(steps: number, { share }: Moment): number {
  return steps + 1 - share;
}
