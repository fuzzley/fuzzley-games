// Holds what a wall game's debug menu sets: the numbers it tunes, the field's
// depth over the room's, whether every level is open, and whether the run
// under way keeps no records. Kept apart from the menu component so a game's
// main chunk can read it without loading the menu's UI.

import { type Signal, computed, signal } from "@angular/core";
import {
  type TunedValues,
  type Tuning,
  createTuning,
} from "@fz/game-ui/debug_menu";
import { LEAST_DEPTH, MOST_DEPTH, isDepth } from "../rules/field";
import type { RecordsMenu, RunOpened } from "./records";
import type { ReportsMenu } from "./reported";

/**
 * Holds what a wall game's debug menu sets: the numbers it tunes, the field's
 * depth over the room's, and whether every level is open. None of them are
 * persisted, as they affect only the current session.
 *
 * A wall game's `DebugService` extends it, handing it the game's default
 * tuned numbers and a predicate reporting whether the current tuning moves a
 * rule value that invalidates certificates.
 */
export abstract class WallDebugService<T extends TunedValues<T>>
  implements RecordsMenu, ReportsMenu
{
  /** The numbers the menu tunes: the game's own until it tunes them. */
  readonly tuning: Tuning<T>;

  private readonly depthSet = signal<number | null>(null);

  private readonly levelsOpen = signal(false);

  private readonly runLatch = signal(false);

  /** The field's depth the menu sets over the room's, or null for the room's own. */
  readonly depth = this.depthSet.asReadonly();

  /** Whether the menu opens every level, locked or not. */
  readonly everyLevelOpen = this.levelsOpen.asReadonly();

  /** Whether a number the rules read has moved, which leaves the certificates stale. */
  readonly certificatesStale: Signal<boolean>;

  /**
   * Whether the run under way keeps no records: it was started at a level
   * the player hadn't opened, played a certificate's line, or was taken up
   * as played off the record, or a number was retuned at some moment since
   * it began, even if the menu has put it back since. A depth set costs it
   * nothing, as a window of that size would give it.
   */
  readonly runOffRecord = this.runLatch.asReadonly();

  protected constructor(tuned: T, stale: (values: T) => boolean) {
    this.tuning = createTuning(tuned);
    this.certificatesStale = computed(() => stale(this.tuning.tuning()));
    this.tuning.onTune(() => {
      if (this.tuning.retuned()) this.runLatch.set(true);
    });
  }

  /**
   * Begins watching a new run's records: it keeps none if a number is
   * retuned now or later in it, if it starts at a level the player hasn't
   * opened (`locked`), as every level open allows, if it plays a
   * certificate's line (`certified`), or if storage or a bug report kept it
   * as played off the record (`kept`).
   */
  startRun({
    kept = false,
    locked = false,
    certified = false,
  }: RunOpened = {}): void {
    this.runLatch.set(kept || locked || certified || this.tuning.retuned());
  }

  /**
   * Sets the field's depth over the room's, or gives it back to the room's
   * with null; throws a `RangeError` for a depth no field has.
   */
  setDepth(depth: number | null): void {
    if (depth !== null && !isDepth(depth)) {
      throw new RangeError(
        `No field is ${String(depth)} deep: the depths run from ${String(LEAST_DEPTH)} to ${String(MOST_DEPTH)}.`,
      );
    }
    this.depthSet.set(depth);
  }

  /**
   * Opens every level, or only those the player has, as its checkbox says.
   * It costs no run its records until one starts at a level the player
   * hadn't opened.
   */
  openEveryLevel(open: boolean): void {
    this.levelsOpen.set(open);
  }
}
