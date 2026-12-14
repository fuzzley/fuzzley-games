// The waiting crowd's deal: a set is one of every shape in play, and each
// clump that comes in is drawn from the crowd at random. A new set joins
// when those left are all one shape, so the crowd always shows 2 shapes or
// more and the next is never known, and the shapes a level brings join as
// it comes.

import { itemAt } from "@fz/core/records";
import { ARRIVALS, type ShapeId } from "../clumps/shapes";
import { drawOf } from "../game/draws";
import type { Game } from "../game/game";

/** Returns the shapes in play at a level, a set of them, in the order they join the crowd. */
export function shapesAt(level: number): readonly ShapeId[] {
  return ARRIVALS.slice(0, level).flat();
}

/** Returns the shapes that join the crowd as the level goes from one to another, in the order they join. */
export function arrivalsBetween(
  levelBefore: number,
  levelAfter: number,
): readonly ShapeId[] {
  return ARRIVALS.slice(levelBefore, levelAfter).flat();
}

/**
 * Draws the next shape from a game's crowd at random, a new set joining
 * first where those left are all one shape, or none.
 *
 * The crowd tells shapes apart by id, where the sketch tells them apart by
 * the record each is.
 */
export function dealNext(game: Game): ShapeId {
  if (new Set(game.crowd).size < 2) {
    game.crowd.push(...shapesAt(game.level));
  }
  const at = Math.floor(drawOf(game) * game.crowd.length);
  const shape = itemAt(game.crowd, at);
  game.crowd.splice(at, 1);
  return shape;
}

/** Has the shapes a game's level brought since another level join its crowd. */
export function joinArrivals(game: Game, levelBefore: number): void {
  game.crowd.push(...arrivalsBetween(levelBefore, game.level));
}
