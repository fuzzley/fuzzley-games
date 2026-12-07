// Where the game keeps its saved state in browser storage. Renaming a key
// loses what every player saved under it.

/** Where the game in play is kept. Renaming it loses every player's. */
export const SAVED_GAME_KEY = "house-of-loom-game";

/** Where the progress is kept, apart from the game, as its stars outlive a game lost. Renaming it loses every player's. */
export const PROGRESS_KEY = "house-of-loom-progress";

/** Where the album is kept, apart from the game, as its looks outlive a game lost too. Renaming it loses every player's looks. */
export const ALBUM_KEY = "house-of-loom-album";
