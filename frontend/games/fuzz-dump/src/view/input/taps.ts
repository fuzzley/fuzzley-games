import type { Command } from "../../rules/play/commands";
import type { BoardLayout } from "../board/layout";

/**
 * Returns what a tap at a place across the canvas asks, in device pixels,
 * as the board is laid out: a move to the lane tapped, which the rules make
 * a drop where the lane is one of the clump's own, or null for a tap beside
 * every lane.
 *
 * Stand-in (V4): no tap asks anything.
 */
export function columnTap(_x: number, _layout: BoardLayout): Command | null {
  return null;
}
