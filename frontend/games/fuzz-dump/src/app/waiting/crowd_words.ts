import { count } from "@fz/core/format";
import { SHAPE_IDS } from "../../rules/clumps/shapes";
import type { WaitingCounts } from "../../rules/crowd/counts";
import { SHAPE_NAMES } from "../../rules/run/describe";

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
