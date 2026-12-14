import type { Square } from "@fz/core/grid";
import type { ShapeId } from "./shapes";

/** How many quarter turns clockwise a clump stands at from its shape's own. */
export type Turn = 0 | 1 | 2 | 3;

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
