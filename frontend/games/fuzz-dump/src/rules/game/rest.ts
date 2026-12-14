// How a clump comes to rest: its fuzzballs join the pile, each taking an id,
// what they filled clears in waves and what that cut loose falls, the game
// scores it, and the next clump comes in.

import { squaresOf } from "../clumps/clump";
import { SHAPES } from "../clumps/shapes";
import { clearFull } from "../tray/falls";
import { fallRoomOf, lowered } from "../tray/landing";
import { type Placed, placeAt } from "../tray/tray";
import { bringIn } from "./arrival";
import type { Game } from "./game";
import { levelUp } from "./levels";
import type { RestRecord, Wave } from "./records";
import { DROP_POINTS, scoredWave, withStatic } from "./scoring";

/** Drops the clump in play as far as it can fall and brings it to rest, and returns what that did, or null with no clump in play or the game over. */
export function drop(game: Game): RestRecord | null {
  const { clump } = game;
  if (clump === null || game.over) {
    return null;
  }
  const by = fallRoomOf(game.tray, clump);
  game.clump = lowered(clump, by);
  return rest(game, by);
}

/**
 * Brings the clump in play to rest where it is, clears what it filled,
 * brings the next clump in, and returns what that did, or null with no
 * clump in play or the game over.
 *
 * A clump that would rest reaching above the sky has no room: it stays in
 * play where it is, and the game is over, as where a clump has no room to
 * come in. Once it is over, the clump it keeps comes to rest nowhere, so
 * nothing fills the tray at the end (C19).
 *
 * @param dropped How many rows the player dropped it, which score a point
 *   each.
 */
export function rest(game: Game, dropped = 0): RestRecord | null {
  const { clump } = game;
  if (clump === null || game.over) {
    return null;
  }
  const squares = squaresOf(clump);
  if (squares.some(({ y }) => y < 0)) {
    game.over = true;
    return {
      placed: [],
      dropped,
      waves: [],
      levelBefore: game.level,
      levelAfter: game.level,
      over: true,
    };
  }
  const { kind } = SHAPES[clump.shape];
  const placed = squares.map((at): Placed => {
    const cell = { kind, id: game.nextId };
    game.nextId += 1;
    placeAt(game.tray, at, cell);
    return { at, cell };
  });
  game.clump = null;
  game.clumps += 1;
  game.pocketUsed = false;
  game.score += dropped * DROP_POINTS;
  const levelBefore = game.level;
  const waves = settle(game);
  levelUp(game);
  bringIn(game);
  return {
    placed,
    dropped,
    waves,
    levelBefore,
    levelAfter: game.level,
    over: game.over,
  };
}

/** Clears what the clump filled, wave by wave, and scores each wave. */
function settle(game: Game): readonly Wave[] {
  return clearFull(game.tray).map((round, place) => {
    const wave = scoredWave(round, game.level, place + 1);
    game.score += wave.score;
    game.rows += wave.rows.length;
    game.static = withStatic(game.static, wave.static);
    return wave;
  });
}
