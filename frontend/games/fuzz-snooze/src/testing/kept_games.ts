// Games under way as the game keeps one, each a recorded game's or played on
// from one, for the scripts under `tools/` to hand a page to take up.

import { type Field, steerField, stepField } from "../rules/field/field";
import { savedFieldOf } from "../rules/run/saved_field";
import type { SavedGame } from "../rules/run/saved_game";
import { STILL } from "../rules/you/steer";
import { fieldWhere, recordedGame } from "./replay";
import type { ScriptMoment } from "./script_api";

/** The game every moment is of: the best player's at Normal, 24 waves long. */
const GAME = recordedGame("Steady", "normal");

/** How each moment's field is come to. */
const FIELDS: Readonly<Record<ScriptMoment, () => Field>> = {
  // Half a second before the end, which no spark sent up from there puts off.
  landing: () => {
    const end = Math.max(...GAME.marks.map(({ step }) => step));
    return fieldWhere(({ steps }) => steps === end - 30, [GAME]);
  },
  // The 20th wave's 30 sleepers, all of them still asleep: you have slid
  // under them with no sparks until your static is full, and stand where a
  // jolt runs up a long chain of the light ones.
  jolt: () => {
    const field = fieldWhere(
      ({ wave, flock }) => wave === 20 && flock !== null,
      [GAME],
    );
    slideToAndFro(field, 505);
    return field;
  },
};

/** Returns a game under way at a moment, as storage keeps it. */
export function keptGame(moment: ScriptMoment): SavedGame {
  const field = savedFieldOf(FIELDS[moment]());
  return { tuned: false, reported: false, field };
}

/** Slides you on a field for so many steps, right first, and back each time a wall or a sleeper on the rug stops you. */
function slideToAndFro(field: Field, steps: number): void {
  let way: -1 | 1 = 1;
  for (let step = 0; step < steps; step++) {
    const { x } = field.you;
    steerField(field, { ...STILL, way });
    stepField(field);
    if (field.you.x === x) way = way === 1 ? -1 : 1;
  }
}
