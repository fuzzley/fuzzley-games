import type { Level } from "../rules/levels/level";
import {
  type LevelData,
  type LevelEntry,
  parseLevel,
} from "../rules/levels/levels";
import { COLUMNS } from "../rules/tuning";

/** Returns the first level of the bricks drawn, each row filled out with gaps, drawing from the capsules given. */
export function entryOf(
  rows: readonly string[],
  capsules: readonly string[] = [],
): LevelEntry {
  const bricks = rows.map((row) => row.padEnd(COLUMNS, "."));
  const data: LevelData = {
    id: "spec",
    name: "Spec",
    mark: 5,
    bricks,
    capsules,
  };
  return {
    number: 1,
    set: {
      id: "spec",
      name: "Spec",
      place: "playroom",
      drops: 0,
      levels: [data],
    },
    data,
  };
}

/** Returns a level of the bricks drawn, as {@link entryOf} lays it out, ready to play. */
export function levelOf(
  rows: readonly string[],
  capsules: readonly string[] = [],
): Level {
  return parseLevel(entryOf(rows, capsules));
}
