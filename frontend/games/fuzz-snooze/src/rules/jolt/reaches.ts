import { within } from "../exact";
import type { Field } from "../field/field";
import type { Sleeper } from "../flock/flock";

/** Describes how a jolt's static comes to a sleeper of the flock. */
export interface Reach {
  /** How many sleepers it runs through on its way there, a whole number from 0. */
  readonly links: number;
  /** The last of those, or null where it comes straight from you. */
  readonly from: Sleeper | null;
}

/**
 * Returns every sleeper of the flock that a jolt fired from where you are
 * would wake, the first it strikes first, and how its static comes to each.
 *
 * It strikes the lowest sleeper above you, and runs on through every one of
 * its kind that touches, as they are drawn, so rows that have swung out of
 * line pass less on.
 */
export function joltReaches(field: Field): ReadonlyMap<Sleeper, Reach> {
  const reached = new Map<Sleeper, Reach>();
  const first = firstAbove(field);
  if (first === null || field.flock === null) return reached;
  const alike = field.flock.sleepers.filter(({ kind }) => kind === first.kind);
  reached.set(first, { links: 0, from: null });
  // A map is read on through what is added to it on the way.
  for (const [from, { links }] of reached) {
    for (const other of alike) {
      if (reached.has(other)) continue;
      if (!within(from, other, field.tuning.touchReach)) continue;
      reached.set(other, { links: links + 1, from });
    }
  }
  return reached;
}

/** Returns the sleeper of the flock that a jolt strikes first: the lowest within its reach to each side of you, and of two level with each other the nearer to straight above you. */
function firstAbove({ flock, you, tuning }: Field): Sleeper | null {
  let first: Sleeper | null = null;
  let nearest = Infinity;
  for (const sleeper of flock?.sleepers ?? []) {
    const off = Math.abs(sleeper.x - you.x);
    if (off > tuning.joltReach) continue;
    const isLower = first === null || sleeper.y < first.y;
    const isNearer = sleeper.y === first?.y && off < nearest;
    if (!isLower && !isNearer) continue;
    first = sleeper;
    nearest = off;
  }
  return first;
}
