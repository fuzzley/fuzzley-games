import { itemAt } from "@fz/core/records";
import type { FieldEvent } from "../../rules/field/events";
import type { Feel } from "../feel";
import { type SoundName, WAKE_SOUNDS } from "./sounds";

/**
 * Picks the sound the scene plays for each event of the field, and keeps how
 * far up its notes a run of wakes has climbed.
 */
export class FieldSounds {
  /** The note the last wake played, from 0, the lowest. */
  private note = 0;
  /** When the last wake was heard, in milliseconds of play, or long before any for none. */
  private wokeAt = Number.NEGATIVE_INFINITY;

  /**
   * Returns the sound an event plays, or null for one that plays none, given
   * the milliseconds of play it was heard at, by which a wake soon after
   * another plays the next note up.
   *
   * It is asked once for each event, in order, as each wake asked for moves
   * the run on. The first wave's `wave` plays none, since the shell asks for
   * "start" as a game begins.
   */
  soundOf(
    event: Readonly<Pick<FieldEvent, "kind" | "count">>,
    playMs: number,
    feel: Feel,
  ): SoundName | null {
    const { kind } = event;
    switch (kind) {
      case "wave":
        return event.count === 1 ? null : "wave";
      case "wake":
        return this.nextNote(playMs, feel.ladderHoldsMs);
      // The wake the static brings, in this step or a few on, has the sound.
      case "arc":
        return null;
      case "stir":
      case "drowsy":
      case "wide":
      case "ready":
      case "jolt":
      case "spark":
      case "yawn":
      case "pop":
      case "push":
      case "rock":
      case "roll":
      case "land":
      case "low":
      case "cleared":
      case "over":
        return kind;
    }
  }

  /** Starts a run of wakes again from the lowest note, as another game comes on the board. */
  forget(): void {
    this.note = 0;
    this.wokeAt = Number.NEGATIVE_INFINITY;
  }

  /** Returns the note a wake plays: the next up, or the highest again, where the last wake was that soon before, and the lowest where not. */
  private nextNote(playMs: number, holdsMs: number): SoundName {
    const climbs = playMs - this.wokeAt <= holdsMs;
    this.note = climbs ? Math.min(this.note + 1, WAKE_SOUNDS.length - 1) : 0;
    this.wokeAt = playMs;
    return itemAt(WAKE_SOUNDS, this.note);
  }
}
