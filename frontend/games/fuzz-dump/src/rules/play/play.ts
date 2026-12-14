import { FieldPlay, type PlayFrame } from "@fz/core/field_play";
import { newGame } from "../game/game";
import { logArrival } from "./control";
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
    super(field, FIELD_RULES, createPlayClock(), { alpha: 0 });
  }
}

/** Returns the play of a new game from a seed, its first clump coming in as it begins. */
export function startPlay(seed: number): FuzzDumpPlay {
  const field = createField(newGame(seed));
  logArrival(field, false);
  return new FuzzDumpPlay(field);
}
