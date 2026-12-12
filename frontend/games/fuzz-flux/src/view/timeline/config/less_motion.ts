// Less motion, the setting a player turns on in Settings, or the system
// asks for. A move's draft is built in one motion or the other: with Less
// motion it has no shake, flash or glow, a quarter of the fluff, no
// flights to the goal, no hop of the whole board and no gust sway, while
// swaps, hops and falls stay, and each event plays its own version of what
// it moves by it, as a brick's and a bunch's do. The teaching hand, too,
// slides with no growing in or out.

import type { FeelTuning } from "./feel";
import type { Effect } from "../timeline";

/** Every motion a player can set moves to play in: in full, or with Less motion. */
export const MOTIONS = ["full", "less"] as const satisfies readonly string[];

/** A motion a player sets, such as "less". */
export type Motion = (typeof MOTIONS)[number];

/** Returns what Less motion keeps of a move's effects: no shake and no flash, and a quarter of each fluff's tufts, none where that rounds to none. */
export function withLessMotion(
  effects: readonly Effect[],
  feel: FeelTuning,
): readonly Effect[] {
  return effects.flatMap((effect): readonly Effect[] => {
    switch (effect.what) {
      case "shake":
      case "flash":
        return [];
      case "fluff": {
        const count = Math.round(effect.count * feel.lessMotionFluff);
        return count > 0 ? [{ ...effect, count }] : [];
      }
      case "ring":
      case "streak":
      case "bolt":
      case "gust-line":
        return [effect];
    }
  });
}
