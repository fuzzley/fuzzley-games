import { Injectable, inject } from "@angular/core";
import { type Unversioned, keepSaved } from "@fz/ui/storage";
import { readSavedGame, savedGameOf } from "../../rules/run/saved_game";
import { GameService } from "./game.service";
import { SAVED_GAME } from "./saved_game";

/**
 * Keeps the game under way, and takes it up again, paused, as the page
 * loads (C15), so a reload or a phone dropping the tab loses little.
 *
 * Only a game under way is kept: one waiting for Play, or one that has
 * ended, is not. It is written as a game begins, pauses, goes on or ends,
 * as a clump comes to rest, is pocketed or the pile is shaken, and as the
 * page is hidden or goes away, rather than at every frame. Something must
 * inject it at startup for the game to be taken up.
 *
 * A game a bug report carried is kept marked so (`reported`), and taken up
 * so, as it is still not the player's own; an entry kept without the mark
 * is the player's.
 */
@Injectable({ providedIn: "root" })
export class SavedGameService {
  private readonly game = inject(GameService);

  constructor() {
    keepSaved({
      ...SAVED_GAME,
      save: () => this.saved(),
      restore: (saved) => {
        const game = readSavedGame(saved);
        if (game !== null) this.game.takeUp(game, saved["reported"] === true);
      },
      track: () => {
        this.game.outcome();
        this.game.runs();
        this.game.savePoints();
      },
    });
  }

  /** Returns the game under way as it is kept, marked where a bug report carried it, or null where none is. */
  private saved(): Unversioned | null {
    if (!this.game.inProgress()) return null;
    const saved = savedGameOf(this.game.game());
    return saved !== null && this.game.reported()
      ? { ...saved, reported: true }
      : saved;
  }
}
