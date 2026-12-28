// Games under way as the game keeps one, each a recorded game's or played on
// from one, for the scripts under `tools/` to hand a page to take up.

import { type Field, steerField, stepField } from "../rules/field/field";
import { savedFieldOf } from "../rules/run/saved_field";
import type { SavedGame } from "../rules/run/saved_game";
import { STILL } from "../rules/you/steer";
import { isStaticFull } from "../rules/you/static";
import { fieldWhere, recordedGame } from "./replay";
import type { ScriptMoment } from "./script_api";

/** How each moment's field is come to, each in a recorded game at Normal. */
const FIELDS: Readonly<Record<ScriptMoment, () => Field>> = {
  // Half a second before the end, which no spark sent up from there puts off.
  landing: () => {
    const game = recordedGame("Steady", "normal");
    const end = Math.max(...game.marks.map(({ step }) => step));
    return fieldWhere(({ steps }) => steps === end - 30, [game]);
  },
  // The 14th wave's flock, 18 of its 21 still in it: a spark in the air as it
  // came has woken one, and its 2 tumblers have rolled out. You have slid
  // under it, sending up no more, until your static was full, then stood where
  // 6 light ones sway in over you, which a jolt runs up through, until it was
  // low enough for a picture to show it large.
  jolt: () => {
    const field = fieldWhere(
      ({ wave, flock }) => wave === 14 && flock !== null,
      [recordedGame("New", "normal")],
    );
    slideUntilFull(field);
    standUntilLow(field, 3.7, 3.4);
    return field;
  },
};

/** Returns a game under way at a moment, as storage keeps it. */
export function keptGame(moment: ScriptMoment): SavedGame {
  const field = savedFieldOf(FIELDS[moment]());
  return { tuned: false, reported: false, field };
}

/** Slides you on a field, right first, and back each time a wall or a napper stops you, until your static is full, or the game over. */
function slideUntilFull(field: Field): void {
  let way: -1 | 1 = 1;
  while (!isStaticFull(field) && !field.over) {
    const { x } = field.you;
    steerField(field, { ...STILL, way });
    stepField(field);
    if (field.you.x === x) way = way === 1 ? -1 : 1;
  }
}

/** Slides you on a field to a place, in widths from the sky's left edge, and stands you there until the flock is down to a height, in widths, or gone, or the game over. */
function standUntilLow(field: Field, to: number, low: number): void {
  while (field.flock !== null && field.flock.y > low && !field.over) {
    steerField(field, { ...STILL, to });
    stepField(field);
  }
}
