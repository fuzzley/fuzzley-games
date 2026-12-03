import type { Signal } from "@angular/core";
import {
  type IdentifiedLevel,
  clearedOf,
  isOpen as isLevelOpen,
} from "@fz/core/levels";
import { type StoredAt, type StoredSignal, storedSignal } from "@fz/ui/storage";

/**
 * Keeps the levels a game's player has cleared, which open the levels
 * after them.
 *
 * A game's service extends it, handing it where they are kept and its
 * levels, as it is made in an injection context. Hand it only levels
 * cleared on the record.
 */
export abstract class StoredProgress {
  private readonly state: StoredSignal<ReadonlySet<string>>;

  /** The ids of the levels cleared. */
  readonly cleared: Signal<ReadonlySet<string>>;

  protected constructor(
    at: StoredAt,
    private readonly levels: readonly IdentifiedLevel[],
  ) {
    this.state = storedSignal({
      ...at,
      read: (saved) => clearedOf(saved?.["cleared"], levels),
      write: (cleared) => ({ cleared: [...cleared] }),
    });
    this.cleared = this.state.asReadonly();
  }

  /** Returns whether a run may start at a level, by its number. */
  isOpen(level: number): boolean {
    return isLevelOpen(this.levels, this.state(), level);
  }

  /** Keeps a level cleared, by its id, which opens the next. */
  recordCleared(id: string): void {
    if (this.state().has(id)) return;
    this.state.update((cleared) => new Set([...cleared, id]));
  }

  /** Forgets every level cleared, as Clear history does, which leaves the first alone open. */
  clear(): void {
    this.state.forget();
  }
}
