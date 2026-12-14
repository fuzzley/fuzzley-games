// A number moved over time by its keys, each from wherever the key before
// left it, so a scene can sample where it stands at any moment, the same on
// every run and at any frame rate. The easings a key names are the game's
// own, which hands in how far each has gone a share through its time; those
// several games name alike are in `easing.ts`.

import { lerp } from "./math";
import { itemAt } from "./records";

/** Describes a number moving, from wherever it stands as the key starts, by an easing the game names. */
export interface Key<E> {
  /** When it starts, in milliseconds. */
  readonly atMs: number;
  /** How long it takes, 0 to jump. */
  readonly ms: number;
  readonly to: number;
  readonly easing: E;
}

/** Returns a list in the order its items start, those that start together in the order given. */
export function byStart<T extends { readonly atMs: number }>(
  items: readonly T[],
): readonly T[] {
  return [...items].sort((a, b) => a.atMs - b.atMs);
}

/**
 * Returns a number at a moment, from where it stood, each of its keys that
 * has started by then moving it on from where the one before left it, as
 * far as `ease` says its easing has gone a share through its time.
 *
 * The keys are in the order they start, as `byStart()` puts them. A key
 * stops where the next starts, and one of no time jumps.
 */
export function valueAt<E>(
  from: number,
  keys: readonly Key<E>[],
  ms: number,
  ease: (easing: E, done: number) => number,
): number {
  let value = from;
  for (let index = 0; index < keys.length; index++) {
    const key = itemAt(keys, index);
    if (key.atMs > ms) {
      break;
    }
    const next = keys[index + 1];
    const untilMs = next !== undefined && next.atMs <= ms ? next.atMs : ms;
    const done = key.ms > 0 ? Math.min(1, (untilMs - key.atMs) / key.ms) : 1;
    value = lerp(value, key.to, ease(key.easing, done));
  }
  return value;
}
