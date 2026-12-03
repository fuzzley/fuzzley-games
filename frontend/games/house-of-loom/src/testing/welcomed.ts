// A game kept by a player come back to it, Liana's welcome answered, for a
// spec that renders the whole page about something else: a game begun anew
// begins at the welcome, which would stand over the page and take its focus.

import type { Provider } from "@angular/core";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import { SAVED_GAME_VERSION } from "../rules/game/saved_game";

/** Where the shell keeps the game in play, as `SavedGameService` names it. */
const SAVED_GAME_KEY = "house-of-loom-game";

/** Returns a store holding a game begun anew whose welcome is answered, as a game kept before the welcome was is read back. */
export function provideWelcomedGame(): Provider {
  const storage = new MemoryStorage();
  storage.setItem(
    SAVED_GAME_KEY,
    JSON.stringify({ version: SAVED_GAME_VERSION }),
  );
  return provideMemoryStorage(storage);
}
