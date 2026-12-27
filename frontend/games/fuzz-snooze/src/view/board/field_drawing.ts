import type { CellFit } from "@fz/phaser/layout";
import type { FieldEvent } from "../../rules/field/events";
import type { Fuzzball } from "../art/fuzzballs";
import { Effects } from "../effects/effects";
import type { Feel } from "../feel";
import { poseSleeper } from "../life/flock_life";
import { type Moment, momentOf } from "../life/moment";
import { createPose } from "../life/pose";
import { poseNapper } from "../life/rug_life";
import { poseTumbler } from "../life/tumbler_life";
import { YourLife } from "../life/your_life";
import { addSpark, addYawn } from "./air";
import { addFuzzball } from "./draws";
import { type FieldFrame, type Frame, clearFrame, createFrame } from "./frame";

/**
 * Works out all a frame draws of the field: where each thing is between two
 * steps, how each fuzzball looks and moves, and what plays out after an
 * event.
 *
 * It is handed each event once, and remembers what it set off until that has
 * played out.
 */
export class FieldDrawing {
  /** The frame, written over each time. */
  private readonly frame = createFrame();
  /** How the fuzzball being drawn is posed, written over for each. */
  private readonly pose = createPose();
  /** The moment being drawn, written over each time. */
  private moment: Moment | null = null;
  /** The play's milliseconds as the game was heard to end, or long ago for one that hasn't been. */
  private endedAt = -Infinity;
  /** What plays out after the events heard so far. */
  private effects = new Effects();
  /** You, as you have leaned and sagged so far. */
  private you = new YourLife();

  /** Takes an event of the field in, at the milliseconds of play it was heard at, to play out from there. */
  hear(event: Readonly<FieldEvent>, playMs: number): void {
    if (event.kind === "over") this.endedAt = playMs;
    this.effects.hear(event, playMs);
  }

  /** Forgets how you leaned and sagged and what earlier events set off, as another game comes on the board. */
  forget(): void {
    this.endedAt = -Infinity;
    this.effects = new Effects();
    this.you = new YourLife();
  }

  /**
   * Returns what to draw of the field now, on a layout, by a feel: one frame,
   * written over by the next call.
   */
  draw(fieldFrame: FieldFrame, layout: CellFit, feel: Feel): Readonly<Frame> {
    const { frame, pose } = this;
    const { field } = fieldFrame;
    const moment = (this.moment = momentOf(
      fieldFrame,
      feel,
      this.endedAt,
      this.moment,
    ));
    clearFrame(frame);
    for (const napper of field.rug) {
      poseNapper(pose, napper, field.you.x, moment);
      this.add(napper.kind, layout);
    }
    this.you.pose(pose, field, moment);
    this.add("you", layout);
    if (field.flock !== null) {
      for (const sleeper of field.flock.sleepers) {
        poseSleeper(pose, sleeper, moment);
        this.add(sleeper.kind, layout);
      }
    }
    for (const tumbler of field.tumblers) {
      poseTumbler(pose, tumbler, moment);
      this.add(tumbler.kind, layout);
    }
    for (const yawn of field.yawns) addYawn(frame.yawns, layout, yawn, moment);
    for (const spark of field.sparks) {
      addSpark(frame.sparks, layout, spark, moment);
    }
    this.effects.addTo(frame, layout, pose, moment);
    return frame;
  }

  /** Adds a fuzzball to the frame as it is posed, over those added before it. */
  private add(fuzzball: Fuzzball, layout: CellFit): void {
    addFuzzball(this.frame.fuzzballs, layout, fuzzball, this.pose);
  }
}
