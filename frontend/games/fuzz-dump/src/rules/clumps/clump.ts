import type { Square } from "@fz/core/grid";
import { itemAt, recordOf } from "@fz/core/records";
import { SHAPES, SHAPE_IDS, type Shape, type ShapeId } from "./shapes";

/** Every turn a clump may stand at, from its shape's own, each a quarter clockwise from the last. */
export const TURNS = [0, 1, 2, 3] as const satisfies readonly number[];

/** How many quarter turns clockwise a clump stands at from its shape's own. */
export type Turn = (typeof TURNS)[number];

/**
 * Describes the clump in play: its shape, quarter turns clockwise, and its
 * box's top left.
 *
 * Its fuzzballs carry no ids until it comes to rest (C18), so the clump is
 * its shape and its place alone.
 */
export interface Clump {
  readonly shape: ShapeId;
  readonly turn: Turn;
  /** Its box's top left square, which may lie past a wall or above the sky where the box has no fuzzball. */
  readonly at: Square;
}

/** The places a turn tries, in order, as a step from where the clump is: where it is, 1 left, 1 right, 1 up, up and left, and up and right. */
const NUDGES: readonly Square[] = [
  { x: 0, y: 0 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: -1, y: -1 },
  { x: 1, y: -1 },
];

/** The places a stick's turn tries after the others: 2 left, 2 right and 2 up. */
const STICK_NUDGES: readonly Square[] = [
  { x: -2, y: 0 },
  { x: 2, y: 0 },
  { x: 0, y: -2 },
];

/** Returns the turn a clump stands at once turned a quarter clockwise (1) or back (-1) from another. */
export function turnedOnce(turn: Turn, way: 1 | -1): Turn {
  return itemAt(TURNS, (turn + way + TURNS.length) % TURNS.length);
}

/** Returns where a shape's fuzzballs lie in its box after so many quarter turns clockwise. */
export function turned({ box, cells }: Shape, turn: Turn): readonly Square[] {
  let turnedCells = cells;
  for (let quarter = 0; quarter < turn; quarter++) {
    turnedCells = turnedCells.map(({ x, y }) => ({ x: box - 1 - y, y: x }));
  }
  return turnedCells;
}

/** Where each shape's fuzzballs lie in its box at each turn, worked out once, so a step reads them without making them anew. */
const TURNED_CELLS: Readonly<Record<ShapeId, readonly (readonly Square[])[]>> =
  recordOf(SHAPE_IDS, (id) => TURNS.map((turn) => turned(SHAPES[id], turn)));

/** Returns where a clump's fuzzballs lie in its box at its turn, in its shape's order, the same list each time. */
export function turnedCellsOf({ shape, turn }: Clump): readonly Square[] {
  return itemAt(TURNED_CELLS[shape], turn);
}

/** Returns the squares a clump's fuzzballs cover, in its shape's order. */
export function squaresOf(clump: Clump): readonly Square[] {
  const { at } = clump;
  return turnedCellsOf(clump).map(({ x, y }) => ({
    x: at.x + x,
    y: at.y + y,
  }));
}

/** Returns the turns of a shape that look different from each other, each the first of those that look alike. */
export function distinctTurns(shape: Shape): readonly Turn[] {
  const seen = new Set<string>();
  return TURNS.filter((turn) => {
    const look = lookOf(turned(shape, turn));
    if (seen.has(look)) {
      return false;
    }
    seen.add(look);
    return true;
  });
}

/**
 * Returns the places a turn of a shape tries, in order, as a step from where
 * the clump is: where it is first, then a square sideways and up, and for a
 * stick 2 squares.
 */
export function nudges(shape: Shape): readonly Square[] {
  return isStick(shape) ? [...NUDGES, ...STICK_NUDGES] : NUDGES;
}

/** Returns whether a shape is a stick: a box of 3 or more with its fuzzballs in one row. */
function isStick({ box, cells }: Shape): boolean {
  const { y } = itemAt(cells, 0);
  return box >= 3 && cells.every((cell) => cell.y === y);
}

/** Returns fuzzballs' squares as a text that is the same wherever in a box they lie, and in whatever order. */
function lookOf(cells: readonly Square[]): string {
  const left = Math.min(...cells.map(({ x }) => x));
  const top = Math.min(...cells.map(({ y }) => y));
  return cells
    .map(({ x, y }) => `${String(x - left)},${String(y - top)}`)
    .sort()
    .join(" ");
}
