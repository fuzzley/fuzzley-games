import { Injectable, effect, inject } from "@angular/core";
import { keepSaved, storedSignal } from "@fz/ui/storage";
import {
  SAVED_GAME_VERSION,
  readSavedGame,
  savedGameOf,
  takenUpAfresh,
} from "../../rules/game/saved_game";
import { ALBUM_VERSION, readAlbum, savedAlbumOf } from "../../rules/look/album";
import {
  PROGRESS_VERSION,
  readProgress,
} from "../../rules/visits/saved_progress";
import { GameService } from "./game.service";

/** Where the game in play is kept. Renaming it loses every player's. */
export const SAVED_GAME_KEY = "house-of-loom-game";

/** Where the progress is kept, apart from the game, as its stars outlive a game lost. Renaming it loses every player's. */
const PROGRESS_KEY = "house-of-loom-progress";

/** Where the album is kept, apart from the game, as its looks outlive a game lost too. Renaming it loses every player's looks. */
const ALBUM_KEY = "house-of-loom-album";

/**
 * Keeps the game as it changes (C6), and takes it up again as the page
 * loads: where the player is, the look and the house with every lamp, as
 * the player left them at home, under one key, and the progress and the
 * album each under one of its own, read back first, so a game whose own
 * entry was lost keeps its stars and its looks. A visit in play is not
 * kept, nor Undo's steps, and Liana's welcome waits as every page loads.
 * Something must inject it at startup for the game to be taken up.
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
    const album = storedSignal({
      key: ALBUM_KEY,
      version: ALBUM_VERSION,
      read: readAlbum,
      write: savedAlbumOf,
    });
    game.takeUp({ ...game.game(), progress: progress(), album: album() });
    keepSaved({
      key: SAVED_GAME_KEY,
      version: SAVED_GAME_VERSION,
      save: () => savedGameOf(game.game()),
      restore: (saved) => {
        const takenUp = takenUpAfresh(readSavedGame(saved, progress()));
        game.takeUp({ ...takenUp, album: album() });
      },
    });
    effect(() => {
      progress.set(game.game().progress);
    });
    effect(() => {
      album.set(game.game().album);
    });
  }
}
