import {
  FieldPlay,
  type FieldRules,
  type PlayFrame,
} from "@fz/core/field_play";
import type { FieldEvent } from "../rules/field/events";
import { type Field, steerField, stepField } from "../rules/field/field";
import { MOST_FRAME_MS, createFieldClock } from "../rules/stepper";
import type { Steer } from "../rules/you/steer";
import type { FieldFrame } from "./board/frame";

/** Describes the frame the scene is handed: one record, whose `alpha` and `playMs` each frame writes again. */
interface Frame extends FieldFrame, PlayFrame {
  readonly field: Field;
  alpha: number;
  playMs: number;
}

/** How the rules move a game's field on. */
const RULES: FieldRules<Field, Steer> = { steer: steerField, step: stepField };

/**
 * Plays a game's field, as `FieldPlay` plays a field, by the rules and their
 * clock, and counts how long it has played, which every breath and effect
 * goes by.
 *
 * Make one for each game, so nothing of one game's play carries to the next.
 */
export class SnoozePlay extends FieldPlay<Field, Steer, FieldEvent, Frame> {
  /** The frame the scene draws, whose time of play this writes. */
  private readonly written: Frame;

  constructor(field: Field) {
    const written: Frame = { field, alpha: 0, playMs: 0 };
    super(field, RULES, createFieldClock(), written);
    this.written = written;
  }

  /**
   * Moves the field on as `FieldPlay` does, and counts the frame's time, no
   * more of a stalled one than the field plays, and none of one the clock
   * takes none from, less than 0 or not a number; it counts while the field
   * waits and once it is over, so what is on the board stays alive.
   */
  override advance(
    deltaMs: number,
    steer: Readonly<Steer>,
    hear: (event: Readonly<FieldEvent>) => void,
  ): void {
    if (deltaMs > 0) this.written.playMs += Math.min(deltaMs, MOST_FRAME_MS);
    super.advance(deltaMs, steer, hear);
  }
}
