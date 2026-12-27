import type { FieldEvent } from "../../rules/field/events";
import type { Feel } from "../feel";
import type { SoundName } from "./sounds";

/**
 * Picks the sound the scene plays for each event of the field, and keeps how
 * far up its notes a run of wakes has climbed.
 *
 * Stand-in: every event is silent.
 */
export class FieldSounds {
  /**
   * Returns the sound an event plays, or null for one that plays none, given
   * the milliseconds of play it was heard at, by which a wake soon after
   * another plays the next note up.
   *
   * The first wave's `wave` plays none, since the shell asks for "start" as
   * a game begins.
   */
  soundOf(
    _event: Readonly<FieldEvent>,
    _playMs: number,
    _feel: Feel,
  ): SoundName | null {
    return null;
  }

  /** Starts a run of wakes again from the lowest note, as another game comes on the board. */
  forget(): void {
    // No run of wakes is kept yet.
  }
}
