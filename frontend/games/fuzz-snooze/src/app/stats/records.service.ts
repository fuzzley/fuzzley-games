import { Injectable } from "@angular/core";
import { countOr, isRecord } from "@fz/core/json";
import { recordOf } from "@fz/core/records";
import type { HistoryStore } from "@fz/game-ui/history";
import { type StoredFields, storedSignal } from "@fz/ui/storage";
import { SPEEDS, type Speed } from "../../rules/speed";
import { RECORDS } from "./records";

/** Holds what is kept of the games played at one speed. */
export interface SpeedRecords {
  /** The best score, or 0 before there is one. */
  readonly best: number;
  /** How many games were played to their end. */
  readonly played: number;
}

/** Holds each speed's records. */
export type Records = Readonly<Record<Speed, SpeedRecords>>;

/** The records a player starts with, at any speed. */
const NONE: SpeedRecords = { best: 0, played: 0 };

/**
 * Keeps the player's best score and how many games they played, for each
 * speed, each written as a game ends.
 */
@Injectable({ providedIn: "root" })
export class RecordsService implements HistoryStore {
  private readonly state = storedSignal({ ...RECORDS, read: recordsFrom });

  /** The records so far. */
  readonly records = this.state.asReadonly();

  /**
   * Counts a game as it ends, keeps its score where it is the best at its
   * speed, and returns whether it beat the best before it.
   */
  recordEnd(speed: Speed, score: number): boolean {
    const { best, played } = this.state()[speed];
    this.state.update((records) => ({
      ...records,
      [speed]: { best: Math.max(best, score), played: played + 1 },
    }));
    return score > best;
  }

  /** Forgets every speed's records, here and in storage, as Clear history does. */
  clear(): void {
    this.state.forget();
  }
}

/** Returns the records stored, keeping whatever of them still makes sense. */
function recordsFrom(saved: StoredFields | null): Records {
  return recordOf(SPEEDS, (speed) => speedRecordsFrom(saved?.[speed]));
}

/** Returns one speed's records as stored, each that isn't a count as none. */
function speedRecordsFrom(value: unknown): SpeedRecords {
  if (!isRecord(value)) return NONE;
  return {
    best: countOr(value["best"], NONE.best),
    played: countOr(value["played"], NONE.played),
  };
}
