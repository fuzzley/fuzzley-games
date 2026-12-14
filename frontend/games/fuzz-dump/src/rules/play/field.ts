import type { FieldRules } from "@fz/core/field_play";
import { itemAt } from "@fz/core/records";
import type { Game } from "../game/game";
import { PINNED_TIMING, type Timing } from "../timing";
import { isNearRim } from "../tray/pile";
import type { Command, KeptCommand } from "./commands";
import { PlayEventLog } from "./events";
import { gravity } from "./gravity";
import { repeatHeld } from "./held";
import { doKept, isBusy, logEnd } from "./moments";
import { type Step, stepOf } from "./steps";
import { takeCommand } from "./taking";

/** Describes the field the clock moves on a step at a time: the game, the time, and what each step did. */
export interface Field {
  readonly game: Game;
  /** The numbers the clock plays by, which each step reads as it begins, so one handed in between frames counts from the next step: all but the most steps a frame, which the play's clock takes as it begins. */
  timing: Timing;
  /** The steps played since the game began. */
  now: Step;
  /**
   * The step the pile is busy until after a rest or a shake, at rest once
   * `now` reaches it (C4); a pocket that ends the game sets it to that step.
   */
  busyUntil: Step;
  readonly events: PlayEventLog;
  /** The commands frames have handed on since the last step, which the next step takes, in order. */
  readonly commands: Command[];
  /** The way the player holds the clump going sideways, left (-1) or right (1), the latest held of the two, or neither (0). */
  heldSideways: -1 | 0 | 1;
  /** How many steps the clump has been held going sideways. */
  heldFor: number;
  /** Whether the player holds Move down. */
  heldDown: boolean;
  /** How many steps the clump has waited toward its next fall, counted while it has room to fall. */
  fallFor: number;
  /** How many steps the clump has lain on the pile toward its settle, since it landed or the last restart. */
  settleFor: number;
  /** How many moves and turns made on the pile have started the clump's settle again. */
  settleRestarts: number;
  /** Whether Relaxed is on, so the clump neither falls nor settles by itself (C4). */
  relaxed: boolean;
  /** Drop and Shake pressed while the pile was busy, each once, in the order pressed, done one at a time as it comes to rest (C4). */
  readonly kept: KeptCommand[];
  /** Whether the pile stood near the rim after the last rest or shake, or as the game began or was taken up. */
  nearRim: boolean;
  /** Whether the game's end has been logged. */
  ended: boolean;
  /** Whether the game's last rest ended it, so the rest's beats play the end. */
  endedByRest: boolean;
}

/** Describes what a frame hands the field: the player's commands since the last frame, in order, which it takes before its steps. */
export interface FieldSteer {
  readonly commands: readonly Command[];
}

/**
 * Returns the field of a game as it begins or is taken up, played by a
 * timing, the pinned one unless given: at its first step, the pile at rest,
 * nothing held or kept, no timer under way, Relaxed off, and no event yet,
 * not even for a pile already near the rim.
 */
export function createField(game: Game, timing: Timing = PINNED_TIMING): Field {
  return {
    game,
    timing,
    now: stepOf(0),
    busyUntil: stepOf(0),
    events: new PlayEventLog(),
    commands: [],
    heldSideways: 0,
    heldFor: 0,
    heldDown: false,
    fallFor: 0,
    settleFor: 0,
    settleRestarts: 0,
    relaxed: false,
    kept: [],
    nearRim: isNearRim(game.tray),
    ended: false,
    endedByRest: false,
  };
}

/**
 * How the rules move the field on: a frame's commands handed on, and a
 * step, which takes them as it begins and then plays its millisecond
 * (C4): a held Left or Right's wait to move again, then the clump's fall
 * or its settle, where the pile was at rest as the millisecond began. As
 * the pile comes to rest, a Drop or a Shake kept while it was busy is done
 * in their place.
 *
 * So each frame's commands are taken at its first step, and a frame of no
 * step keeps them for the next frame's. Once the game is over, a step
 * counts the time, and logs the end once the pile is at rest.
 */
export const FIELD_RULES: FieldRules<Field, FieldSteer> = {
  steer: (field, { commands }) => {
    field.commands.push(...commands);
  },
  step: (field) => {
    const { commands } = field;
    for (let index = 0; index < commands.length; index++) {
      takeCommand(field, itemAt(commands, index));
    }
    field.commands.length = 0;
    const busy = isBusy(field);
    field.now = stepOf(field.now + 1);
    if (field.game.over) {
      logEnd(field);
      return;
    }
    if (!isBusy(field) && doKept(field)) {
      return;
    }
    repeatHeld(field);
    if (!busy) {
      gravity(field);
    }
  },
};
