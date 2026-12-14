import type { FieldRules } from "@fz/core/field_play";
import type { Game } from "../game/game";
import type { Command } from "./commands";
import { PlayEventLog } from "./events";
import { type Step, stepOf } from "./steps";

/** Describes the field the clock moves on a step at a time: the game, the time, and what each step did. */
export interface Field {
  readonly game: Game;
  /** The steps played since the game began. */
  now: Step;
  /** The step the pile is busy until after a rest or a shake, at rest once `now` reaches it (C4). */
  busyUntil: Step;
  readonly events: PlayEventLog;
}

/** Describes what a frame hands the field: the player's commands since the last frame, in order, which it takes before its steps. */
export interface FieldSteer {
  readonly commands: readonly Command[];
}

/** Returns the field of a game as it begins: at its first step, the pile at rest, and no event yet. */
export function createField(game: Game): Field {
  return {
    game,
    now: stepOf(0),
    busyUntil: stepOf(0),
    events: new PlayEventLog(),
  };
}

/**
 * How the rules move the field on: the commands of a frame taken, and a
 * step.
 *
 * Stand-in (R2): it takes no command, and a step counts the time and does
 * nothing else.
 */
export const FIELD_RULES: FieldRules<Field, FieldSteer> = {
  steer: () => {
    // A stand-in takes no command.
  },
  step: (field) => {
    field.now = stepOf(field.now + 1);
  },
};
