// A game under way as the game keeps one, set up on a board by hand, for
// the scripts under `tools/` to hand a page to take up.

import type { Game } from "../rules/game/game";
import { type SavedGame, readGame, savedGameOf } from "../rules/run/saved_game";
import { COLUMNS } from "../rules/tray/tray";

/**
 * Returns a game set up on a board by hand as storage keeps it, for a page
 * to take up, its counts of clumps, ids and draws squared with the board.
 *
 * Such a game keeps a new game's counts, which `readGame()` holds to each
 * other and to the board, so they are taken as a game that came to the
 * board would have them: an id for each fuzzball in the tray and in each
 * row cleared, the fewest clumps that took them, and a draw for each clump,
 * the pocket's and the first two dealt.
 *
 * @throws {Error} for a game that is over, which nothing keeps, and for one
 *   the page wouldn't take up, naming the first field `readGame()` can't
 *   trust, such as a level its rows haven't reached.
 */
export function keptRun(game: Game): SavedGame {
  const inTray = game.tray.filter((cell) => cell !== null).length;
  const given = inTray + COLUMNS * game.rows;
  const clumps = Math.ceil(given / 4);
  const squared: Game = {
    ...game,
    clumps,
    nextId: 1 + Math.max(given, 3 * clumps),
    draws: 2 + clumps + (game.pocket === null ? 0 : 1),
  };
  const saved = savedGameOf(squared);
  if (saved === null) throw new Error("A game that is over keeps nothing.");
  const read = readGame(saved, false);
  if (typeof read === "string") {
    throw new Error(`A page wouldn't take the game up: its ${read} is wrong.`);
  }
  return saved;
}
