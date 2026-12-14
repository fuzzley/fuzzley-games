import { FieldPlay, type PlayFrame } from "@fz/core/field_play";
import { type Game, newGame } from "../game/game";
import { type ShownGame, shownGame } from "../game/shown";
import type { Timing } from "../timing";
import { cameIn } from "./arrival";
import type { LoggedEvent } from "./events";
import { FIELD_RULES, type Field, type FieldSteer, createField } from "./field";
import { isSettling } from "./settle";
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

  /** Returns what the view and the shell may read of the game as it stands, its clump settling as the clock counts its settle. */
  gameShown(): ShownGame {
    return shownGame(this.field.game, isSettling(this.field));
  }

  /**
   * Returns whether the game as the rules show it changed since a game was
   * shown in a way no event tells of: the clump's settle began or stopped
   * counting, as Relaxed is turned on or off or the pile's busy time ends
   * under a clump on the pile, or Relaxed, turned on, made the game a
   * relaxed one. A shell that shows the game anew only on events shows it
   * anew then too.
   */
  changedWithoutEvent(shown: ShownGame): boolean {
    return (
      isSettling(this.field) !== shown.settling ||
      this.field.game.relaxed !== shown.relaxed
    );
  }
}

/** Returns the play of a game from where it stands, its clump in play as it has it, played by a timing. */
export function playOf(game: Game, timing: Timing): FuzzDumpPlay {
  return new FuzzDumpPlay(createField(game, timing));
}

/** Returns the play of a new game from a seed, played by a timing, its first clump coming in as it begins. */
export function startPlay(seed: number, timing: Timing): FuzzDumpPlay {
  const field = createField(newGame(seed), timing);
  cameIn(field, false);
  return new FuzzDumpPlay(field);
}
