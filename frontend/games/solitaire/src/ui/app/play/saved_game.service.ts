import { Injectable, effect, inject, signal } from "@angular/core";
import { isRecord } from "@fz/core/json";
import {
  LocalStorageService,
  type StoredFields,
  keepSaved,
} from "@fz/ui/storage";
import { type GamePosition, readGamePosition } from "./game_position";
import { sameOptionValues } from "../catalog/catalog_entry";
import { GameCatalogService } from "../catalog/game_catalog.service";

const STORAGE_KEY = "fsolitaire-saved-game";
/** The shape the game in play is kept in. */
const STORAGE_VERSION = 1;

/**
 * Keeps the game on the table in storage, so a reload carries on with it.
 *
 * One game is kept, whichever is on the table. It is restored at startup when
 * that is the same game played by the same rules, and forgotten once won.
 */
@Injectable({ providedIn: "root" })
export class SavedGameService {
  private readonly storage = inject(LocalStorageService);
  private readonly catalog = inject(GameCatalogService);

  /** Counts the changes to the game on the table, each once its action ends. */
  private readonly changes = signal(0);

  /** Whether the game on the table is won, which leaves nothing to keep. */
  private won = false;

  constructor() {
    this.rewriteEarlier();
    keepSaved({
      key: STORAGE_KEY,
      version: STORAGE_VERSION,
      save: () => (this.won ? null : this.position()),
      restore: (saved) => {
        this.restore(saved);
      },
      track: () => this.changes(),
    });

    effect((onCleanup) => {
      const { game } = this.catalog.session();
      let following = true;
      let changeQueued = false;
      this.won = false;

      // Counted once the action has finished rather than on each metric it
      // publishes: an undo publishes before the game has finished undoing.
      const queueChange = () => {
        if (changeQueued) return;
        changeQueued = true;
        queueMicrotask(() => {
          changeQueued = false;
          if (following) this.changes.update((count) => count + 1);
        });
      };
      const onReset = () => {
        this.won = false;
        queueChange();
      };
      const onWon = () => {
        this.won = true;
        queueChange();
      };

      const stopFollowing = [
        game.state.onChange(queueChange),
        game.on("game-reset", onReset),
        game.on("game-won", onWon),
      ];
      onCleanup(() => {
        following = false;
        for (const stop of stopFollowing) stop();
      });
    });
  }

  /**
   * Rewrites the game a build before versions stored bare in this build's
   * shape, so it is taken up as it was.
   *
   * An entry with a version, this build's or another's, is left as it is.
   */
  private rewriteEarlier(): void {
    const earlier = this.storage.readObject(STORAGE_KEY);
    if (!isRecord(earlier) || "version" in earlier) return;
    const position = this.read(earlier);
    if (position) {
      this.storage.writeVersioned(STORAGE_KEY, STORAGE_VERSION, position);
    }
  }

  /** Restores the saved game if it is the game on the table, by its rules. */
  private restore(kept: StoredFields): void {
    const saved = this.read(kept);
    if (
      saved?.gameId !== this.catalog.selectedId() ||
      !sameOptionValues(saved.options, this.catalog.optionValues())
    ) {
      return;
    }
    try {
      this.catalog.session().game.restore(saved.snapshot);
    } catch (e) {
      console.warn("The saved game does not fit this build:", e);
    }
  }

  /** Returns the game stored, or null when it is malformed. */
  private read(stored: object): GamePosition | null {
    try {
      return readGamePosition(stored);
    } catch (e) {
      console.warn("The saved game is malformed:", e);
      return null;
    }
  }

  /** Returns the game on the table, by its rules, as it is kept. */
  private position(): GamePosition {
    return {
      gameId: this.catalog.selectedId(),
      options: this.catalog.optionValues(),
      snapshot: this.catalog.session().game.snapshot(),
    };
  }
}
