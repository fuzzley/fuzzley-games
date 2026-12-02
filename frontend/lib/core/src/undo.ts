// A value's earlier states, kept so a player can step back to them, at most
// so many: plain functions on frozen records, so a game's rules can keep
// them in their state beside the value.

import { itemAt } from "./records";

/** Describes a value's earlier states, oldest first, at most a depth of them. */
export interface UndoSteps<T> {
  /** The most earlier states kept: a step past it drops the oldest. */
  readonly depth: number;
  /** The earlier states, oldest first. */
  readonly states: readonly T[];
}

/** Describes a step back: the latest earlier state, and the steps kept before it. */
export interface SteppedBack<T> {
  /** The latest earlier state, to put the value back to. */
  readonly state: T;
  /** The steps kept before it. */
  readonly steps: UndoSteps<T>;
}

/**
 * Returns a value's steps before it has any, kept to at most a depth of
 * them.
 *
 * @throws {RangeError} for a depth that isn't a whole number of 1 or more.
 */
export function stepsOf<T>(depth: number): UndoSteps<T> {
  return frozen(checkedDepth(depth), []);
}

/**
 * Returns the steps with the state a value leaves as it changes added as
 * the latest, the oldest dropped where that takes them past their depth.
 *
 * @throws {RangeError} for steps whose depth isn't a whole number of 1 or
 *   more, as a record written by hand or read back can hold.
 */
export function withStep<T>(steps: UndoSteps<T>, state: T): UndoSteps<T> {
  const depth = checkedDepth(steps.depth);
  return frozen(depth, [...steps.states, state].slice(-depth));
}

/**
 * Returns the latest earlier state, to put the value back to, and the
 * steps kept before it, or null where there is none to step back to.
 */
export function stepBack<T>(steps: UndoSteps<T>): SteppedBack<T> | null {
  const { depth, states } = steps;
  if (states.length === 0) return null;
  return Object.freeze({
    state: itemAt(states, states.length - 1),
    steps: frozen(depth, states.slice(0, -1)),
  });
}

/**
 * Returns a depth of steps to keep, where it is a whole number of 1 or
 * more, and throws a `RangeError` for any other.
 */
function checkedDepth(depth: number): number {
  if (!Number.isInteger(depth) || depth < 1) {
    throw new RangeError(
      `An undo keeps a whole number of steps, 1 or more, not ${String(depth)}.`,
    );
  }
  return depth;
}

/** Returns steps of a depth holding a list of states made for them, frozen, the list and all. */
function frozen<T>(depth: number, states: readonly T[]): UndoSteps<T> {
  return Object.freeze({ depth, states: Object.freeze(states) });
}
