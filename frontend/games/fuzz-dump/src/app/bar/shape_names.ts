import { count } from "@fz/core/format";
import { SHAPE_IDS, type ShapeId } from "../../rules/clumps/shapes";
import type { WaitingCounts } from "../../rules/crowd/counts";

/** Describes a shape's name, as a player reads one of it and several. */
export interface ShapeName {
  readonly one: string;
  readonly many: string;
}

/** Each shape's name, in the design's plain words. */
export const SHAPE_NAMES: Readonly<Record<ShapeId, ShapeName>> = {
  "stick-3": { one: "stick of 3", many: "sticks of 3" },
  "stick-4": { one: "stick of 4", many: "sticks of 4" },
  elbow: { one: "elbow", many: "elbows" },
  square: { one: "square", many: "squares" },
  tee: { one: "tee", many: "tees" },
  "hook-right": { one: "right hook", many: "right hooks" },
  "hook-left": { one: "left hook", many: "left hooks" },
  "zigzag-right": { one: "right zigzag", many: "right zigzags" },
  "zigzag-left": { one: "left zigzag", many: "left zigzags" },
};

/**
 * Returns how many of each shape are still to come, in words, in the
 * shapes' fixed order, each shape none are left of left out: "2 sticks of 3,
 * 1 elbow, 1 square".
 */
export function crowdWords(counts: WaitingCounts): string {
  return SHAPE_IDS.filter((shape) => counts[shape] > 0)
    .map((shape) => {
      const { one, many } = SHAPE_NAMES[shape];
      return count(counts[shape], one, many);
    })
    .join(", ");
}
