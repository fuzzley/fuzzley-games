import { recordOf } from "@fz/core/records";
import { SHAPE_IDS, type ShapeId } from "../clumps/shapes";
import type { Game } from "../game/game";

/** Describes how many of each shape wait, in `SHAPE_IDS`' order: never which comes next (C19). */
export type WaitingCounts = Readonly<Record<ShapeId, number>>;

/** Returns how many of each shape a game has still to come, the next among them, every shape counted, in `SHAPE_IDS`' order. */
export function waitingOf({ next, crowd }: Game): WaitingCounts {
  const counts = recordOf(SHAPE_IDS, () => 0);
  counts[next] += 1;
  for (const shape of crowd) counts[shape] += 1;
  return counts;
}
