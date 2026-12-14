import { trayFrom } from "../../../testing/board_picture";
import type { Clump } from "../../clumps/clump";
import { type Game, newGame } from "../game";

/**
 * Returns a new game of seed 1 on a tray drawn as rows of digits, as
 * `trayFrom()` reads them, with a clump in play, or none, and the ids its
 * fuzzballs took counted.
 */
export function gameOn(rows: readonly string[], clump: Clump | null): Game {
  const game = newGame(1);
  const tray = trayFrom(rows);
  game.tray.splice(0, game.tray.length, ...tray);
  game.clump = clump;
  game.nextId = 1 + tray.filter((cell) => cell !== null).length;
  return game;
}
