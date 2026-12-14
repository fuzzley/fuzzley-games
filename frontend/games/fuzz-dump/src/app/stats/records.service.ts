import { Injectable } from "@angular/core";
import { isCount } from "@fz/core/json";
import type { HistoryStore } from "@fz/game-ui/history";
import { type StoredFields, storedSignal } from "@fz/ui/storage";
import { RECORDS, type Records } from "./records";

/** The records a player starts with: no best, and no game played. */
const NO_RECORDS: Records = { best: 0, relaxedBest: 0, played: 0 };

/**
 * Keeps the player's records on the device (C14): the best score, the
 * relaxed best apart from it, and how many games were played, each written
 * as a game ends.
 */
@Injectable({ providedIn: "root" })
export class RecordsService implements HistoryStore {
  private readonly state = storedSignal({ ...RECORDS, read: recordsFrom });

  /** The records so far. */
  readonly records = this.state.asReadonly();

  /**
   * Keeps a game's score as it ends, toward the relaxed best for a game
   * relaxed for any part of it and toward the best for any other, counts it
   * played, and returns whether it beat the best it counts toward.
   */
  recordEnd(score: number, relaxed: boolean): boolean {
    const before = this.state();
    const best = relaxed ? before.relaxedBest : before.best;
    this.state.set({
      best: relaxed ? before.best : Math.max(before.best, score),
      relaxedBest: relaxed
        ? Math.max(before.relaxedBest, score)
        : before.relaxedBest,
      played: before.played + 1,
    });
    return score > best;
  }

  /** Forgets the bests and the games played, here and in storage, as Clear history does. */
  clear(): void {
    this.state.forget();
  }
}

/**
 * Returns the records stored, reading each as none where it isn't a count,
 * or is missing, as from an entry kept before the record was added.
 */
function recordsFrom(saved: StoredFields | null): Records {
  return {
    best: countOr(saved?.["best"], NO_RECORDS.best),
    relaxedBest: countOr(saved?.["relaxedBest"], NO_RECORDS.relaxedBest),
    played: countOr(saved?.["played"], NO_RECORDS.played),
  };
}

/** Returns a value read from storage where it is a count, else the fallback. */
function countOr(value: unknown, fallback: number): number {
  return isCount(value) ? value : fallback;
}
