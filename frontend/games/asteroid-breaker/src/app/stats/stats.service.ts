import { Injectable, inject } from "@angular/core";
import { storedSignal } from "@fz/ui/storage";
import { sectorSpans } from "../../rules/run/progress";
import {
  type RunRecords,
  isNewBest,
  readStats,
  withRecords,
} from "../../rules/run/stats";
import { GAME_WAVES } from "../tokens";

/** Where the records are kept. Renaming it loses every player's. */
export const STATS_KEY = "asteroid-breaker-stats";

/**
 * The shape the records are kept in; a reader drops any other.
 *
 * A best kept without its rules' number reads as made under the first, so
 * the number stays.
 */
const STATS_VERSION = 1;

/**
 * Keeps the player's records at each speed: the runs, the best score, the
 * furthest wave, whether a run has cleared all thirty and the strays
 * brought home, and each sector's best run, each best with the rules'
 * number it was made under.
 */
@Injectable({ providedIn: "root" })
export class StatsService {
  private readonly sectors = sectorSpans(inject(GAME_WAVES)).map(
    ({ id }) => id,
  );
  private readonly state = storedSignal({
    key: STATS_KEY,
    version: STATS_VERSION,
    read: (saved) => readStats(saved, this.sectors),
  });

  /** The records so far. */
  readonly stats = this.state.asReadonly();

  /**
   * Keeps what a change in a run brings to the records, and returns whether
   * the run it ends set a new best: more points than any run before at its
   * speed under its rules.
   */
  record(records: RunRecords): boolean {
    const { speed, ended } = records;
    const newBest =
      ended !== null && isNewBest(this.state(), { ...ended, speed });
    this.state.set(withRecords(this.state(), records));
    return newBest;
  }

  /** Forgets every record at every speed, as Clear history does. */
  clear(): void {
    this.state.forget();
  }
}
