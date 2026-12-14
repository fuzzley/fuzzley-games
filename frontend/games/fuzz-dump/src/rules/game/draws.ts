import { createRandom } from "@fz/core/random";
import type { Game } from "./game";

/**
 * Returns the next number of a game's seed, from 0 up to 1, and counts it
 * among the game's draws (C2).
 *
 * It draws `createRandom()`'s sequence for the seed, the sketch's, again up
 * to the count each time, rather than `drawAt()`'s, whose numbers the golden
 * games don't hold. So a game keeps no generator, and one taken up from a
 * save draws on where it was.
 */
export function drawOf(game: Game): number {
  const random = createRandom(game.seed);
  for (let drawn = 0; drawn < game.draws; drawn++) {
    random();
  }
  game.draws += 1;
  return random();
}
