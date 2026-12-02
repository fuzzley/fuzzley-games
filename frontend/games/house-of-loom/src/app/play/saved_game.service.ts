import { Injectable, effect, inject } from "@angular/core";
import { keepSaved, storedSignal } from "@fz/ui/storage";
import {
  SAVED_GAME_VERSION,
  readSavedGame,
  savedGameOf,
} from "../../rules/game/saved_game";
import {
  PROGRESS_VERSION,
  readProgress,
} from "../../rules/visits/saved_progress";
import { GameService } from "./game.service";

/** Where the game in play is kept. Renaming it loses every player's. */
const SAVED_GAME_KEY = "house-of-loom-game";

/** Where the progress is kept, apart from the game, as its stars outlive a game lost. Renaming it loses every player's. */
const PROGRESS_KEY = "house-of-loom-progress";

/**
 * Keeps the game as it changes (C6), and takes it up again as the page
 * loads: where the player is, the look, the house with every lamp and the
 * visit in play under one key, and the progress under another, read back
 * first, so a game whose own entry was lost keeps its stars. The album,
 * which a key of its own keeps, is left out, and Undo's steps are not
 * kept. Something must inject it at startup for the game to be taken up.
 */
@Injectable({ providedIn: "root" })
export class SavedGameService {
  constructor() {
    const game = inject(GameService);
    const progress = storedSignal({
      key: PROGRESS_KEY,
      version: PROGRESS_VERSION,
      read: readProgress,
    });
    game.takeUp({ ...game.game(), progress: progress() });
    keepSaved({
      key: SAVED_GAME_KEY,
      version: SAVED_GAME_VERSION,
      save: () => savedGameOf(game.game()),
      restore: (saved) => {
        game.takeUp(readSavedGame(saved, progress()));
      },
    });
    effect(() => {
      progress.set(game.game().progress);
    });
  }
}
