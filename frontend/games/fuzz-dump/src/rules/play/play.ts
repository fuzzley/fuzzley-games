import { FieldPlay, type PlayFrame } from "@fz/core/field_play";
import { type Game, newGame } from "../game/game";
import { PINNED_TIMING, type Timing } from "../timing";
import { cameIn } from "./arrival";
import type { LoggedEvent } from "./events";
import { FIELD_RULES, type Field, type FieldSteer, createField } from "./field";
import { createPlayClock } from "./steps";

/**
 * Plays a game's field, as `FieldPlay` plays a field: moves it on by the
 * time the board's frames take, in 1 ms steps, takes the player's commands
 * as each frame begins, and hands on each event once (C4).
 *
 * Make one for each game, so nothing of one game's play carries to the
 * next.
 */
export class FuzzDumpPlay extends FieldPlay<
  Field,
  FieldSteer,
  LoggedEvent,
  PlayFrame
> {
  constructor(field: Field) {
    super(field, FIELD_RULES, createPlayClock(field.timing), { alpha: 0 });
  }

  /**
   * Has the game play by a timing from its next step, as the debug menu
   * tunes one, but for the most steps a frame, which the play keeps as it
   * began. A rest or a shake under way keeps the beats it was reckoned by,
   * and a fall, a settle or a held key's wait counts on toward the timing's
   * number.
   */
  tune(timing: Timing): void {
    this.field.timing = timing;
  }
}

/** Returns the play of a game from where it stands, its clump in play as it has it, played by a timing, the pinned one unless given. */
export function playOf(
  game: Game,
  timing: Timing = PINNED_TIMING,
): FuzzDumpPlay {
  return new FuzzDumpPlay(createField(game, timing));
}

/** Returns the play of a new game from a seed, played by a timing, the pinned one unless given, its first clump coming in as it begins. */
export function startPlay(
  seed: number,
  timing: Timing = PINNED_TIMING,
): FuzzDumpPlay {
  const field = createField(newGame(seed), timing);
  cameIn(field, false);
  return new FuzzDumpPlay(field);
}
