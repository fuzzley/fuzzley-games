// The levels whose every part the game's rules play: those whose board
// holds no element whose rule is still on `STAND_INS`, and whose wind, where
// it turns, the wind's rule turns. The golden games and random-play checks
// run over these levels.

import { isOneOf } from "@fz/core/records";
import { layOut } from "../rules/board/picture";
import { ELEMENT_IDS, type ElementId } from "../rules/catalog/elements";
import { STAND_INS, WIND_RULE } from "../rules/elements/element_rules";
import type { Level } from "../rules/levels/level";
import { LEVEL_SETS } from "../rules/levels/levels";

/** Describes a level whose every part the rules play, and its set id. */
export interface PlayableLevel {
  readonly set: string;
  readonly level: Level;
}

/** Every level across the game's sets whose every part the rules play, in play order. */
export const PLAYABLE_LEVELS: readonly PlayableLevel[] = LEVEL_SETS.flatMap(
  (set) =>
    set.levels.filter(isPlayable).map((level) => ({ set: set.id, level })),
);

/** Returns whether the rules play every part of a level: each element its board holds, and its wind where it turns. */
function isPlayable(level: Level): boolean {
  const turning = level.wind?.turns ?? null;
  return (
    !elementsOn(level).some((element) => isOneOf(element, STAND_INS)) &&
    (turning === null || WIND_RULE.afterMove !== undefined)
  );
}

/** Returns the elements a level's board holds, as its pictures lay it out. */
function elementsOn({ board, dust }: Level): readonly ElementId[] {
  const { placed, dust: layers } = layOut(board, dust);
  const holds: Readonly<Record<ElementId, boolean>> = {
    dust: layers.some((layer) => layer > 0),
    brick: placed.some(({ what }) => what === "brick"),
    cage: placed.some((square) => square.what === "fuzzball" && square.caged),
    sleepyhead: placed.some(({ what }) => what === "sleepyhead"),
    burr: placed.some((square) => square.what === "fuzzball" && square.burred),
  };
  return ELEMENT_IDS.filter((element) => holds[element]);
}
