import { Injectable, inject } from "@angular/core";
import { keepSaved } from "@fz/ui/storage";
import { readSavedGame } from "../../rules/run/saved_game";
import { TuningService } from "../debug/tuning.service";
import { GameService } from "./game.service";
import { SAVED_GAME } from "./saved_game";

/**
 * Keeps the game under way, and takes it up again, paused, as the page
 * loads, so a reload or a phone dropping the tab loses nothing.
 *
 * It is written as each wave's flock comes, as the game starts, pauses, goes
 * on or ends, and as the page is hidden or goes away, rather than at every
 * frame. Something must inject it at startup for the game to be taken up.
 */
@Injectable({ providedIn: "root" })
export class SavedGameService {
  private readonly game = inject(GameService);
  private readonly tuning = inject(TuningService);

  constructor() {
    keepSaved({
      ...SAVED_GAME,
      save: () => this.game.saved(),
      restore: (saved) => {
        const kept = readSavedGame(saved, this.tuning.rules());
        if (kept !== null) this.game.takeUp(kept);
      },
      track: () => {
        this.game.outcome();
        this.game.runs();
        this.game.wave();
      },
    });
  }
}
