// Records the level in play's released rounds in memory for bug reports and
// tracks the round last released, including any drop moment.

import { signal } from "@angular/core";
import type { ReleasedRound } from "../../rules/reported";

/**
 * Keeps the level in play's released rounds in order for bug reports, and
 * exposes the round last released as a signal until cleared or replaced.
 */
export class RoundHistory<T, N, S, R> {
  private rounds: ReleasedRound<T, N, S, R>[] = [];
  private readonly lastState = signal<ReleasedRound<T, N, S, R> | null>(null);

  /** The round last released, updated when dropped, or null when none has been recorded since the last clear or replace. */
  readonly last = this.lastState.asReadonly();

  /** Appends a released round and marks it as the latest. */
  record(released: ReleasedRound<T, N, S, R>): void {
    this.rounds.push(released);
    this.lastState.set(released);
  }

  /** Marks the latest recorded round as dropped at `at` and updates {@link last}. */
  markDropped(at: number): void {
    const current = this.rounds.at(-1);
    if (current === undefined) return;
    const dropped = { ...current, dropped: at };
    this.rounds = [...this.rounds.slice(0, -1), dropped];
    this.lastState.set(dropped);
  }

  /** Returns a shallow copy of the recorded rounds in release order. */
  snapshot(): readonly ReleasedRound<T, N, S, R>[] {
    return [...this.rounds];
  }

  /** Replaces the recorded rounds with those replayed from a bug report and clears {@link last}. */
  replace(rounds: readonly ReleasedRound<T, N, S, R>[]): void {
    this.rounds = [...rounds];
    this.lastState.set(null);
  }

  /** Clears the recorded rounds and latest round as a new level or run begins. */
  clear(): void {
    this.rounds = [];
    this.lastState.set(null);
  }
}
