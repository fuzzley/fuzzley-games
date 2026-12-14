// Where a player may set a clump, and which of those places it chooses, as
// the design's sketch's players do: every place a turn, a slide and a
// straight drop reach, each weighed by what the tray costs afterwards.

import { type Clump, distinctTurns, squaresOf } from "../../rules/clumps/clump";
import { SHAPES, type ShapeId } from "../../rules/clumps/shapes";
import type { Game } from "../../rules/game/game";
import { clearFull } from "../../rules/tray/falls";
import { fallRoomOf, fits, lowered } from "../../rules/tray/landing";
import { COLUMNS, type Tray, placeAt } from "../../rules/tray/tray";
import { costOf } from "./cost";
import type { Dice } from "./dice";

/** Describes a place a clump may come to rest, and what the tray comes to. */
export interface Place {
  /** The clump as it comes to rest. */
  readonly clump: Clump;
  /** What the tray costs afterwards, by `costOf()`. */
  readonly cost: number;
  /** How many rows it clears. */
  readonly rows: number;
  /** The tray afterwards, once the rows it filled have cleared and what they cut loose has fallen. */
  readonly tray: Tray;
}

/**
 * Returns every place a shape may come to rest on a game's tray by a turn,
 * a slide above the sky and a straight drop: each of its turns that look
 * different, and for each, every column from the left wall where it has
 * room above the sky and comes to rest under it.
 *
 * A player never slides a clump under an overhang, so a place only a slide
 * at the bottom reaches isn't among them.
 */
export function placesOf(game: Game, shape: ShapeId): readonly Place[] {
  const { box } = SHAPES[shape];
  const places: Place[] = [];
  for (const turn of distinctTurns(SHAPES[shape])) {
    for (let x = -box; x < COLUMNS; x++) {
      const above: Clump = { shape, turn, at: { x, y: -box } };
      if (fits(game.tray, above)) {
        const clump = lowered(above, fallRoomOf(game.tray, above));
        if (squaresOf(clump).every(({ y }) => y >= 0)) {
          places.push(placeOf(game, clump));
        }
      }
    }
  }
  return places;
}

/**
 * Returns the place a player of some care chooses for a shape on a game's
 * tray, or null where it has none: the places ranked from the least cost,
 * those that cost alike in `placesOf()`'s order, it takes the first on a
 * roll under its care, and on any other roll goes on to the next, to the
 * last.
 *
 * @param care The chance that it takes each place it comes to, from 0 up
 *   to 1, which takes the best place every time.
 */
export function choiceOf(
  game: Game,
  shape: ShapeId,
  care: number,
  dice: Dice,
): Place | null {
  const ranked = [...placesOf(game, shape)].sort((a, b) => a.cost - b.cost);
  let rank = 0;
  while (rank < ranked.length - 1 && dice() >= care) {
    rank += 1;
  }
  return ranked[rank] ?? null;
}

/** Returns a clump's place as it comes to rest on a copy of a game's tray, its fuzzballs taking the ids they would. */
function placeOf(game: Game, clump: Clump): Place {
  const { kind } = SHAPES[clump.shape];
  const tray = [...game.tray];
  squaresOf(clump).forEach((at, place) => {
    placeAt(tray, at, { kind, id: game.nextId + place });
  });
  const rows = clearFull(tray).reduce(
    (count, round) => count + round.rows.length,
    0,
  );
  return { clump, cost: costOf(tray, rows), rows, tray };
}
