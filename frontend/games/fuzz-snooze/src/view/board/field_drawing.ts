import { lerp } from "@fz/core/math";
import type { CellFit } from "@fz/phaser/layout";
import type { FieldEvent } from "../../rules/field/events";
import { RUG_MIDDLE } from "../../rules/field/sky";
import type { Fuzzball } from "../art/fuzzballs";
import type { Feel } from "../feel";
import { poseSleeper } from "../life/flock_life";
import { type Moment, momentOf } from "../life/moment";
import { createPose, standAt } from "../life/pose";
import { addFuzzball } from "./draws";
import { type FieldFrame, type Frame, clearFrame, createFrame } from "./frame";

/**
 * Works out all a frame draws of the field: where each thing is between two
 * steps, how each fuzzball looks and moves, and what plays out after an
 * event.
 *
 * It is handed each event once, and remembers what it set off until that has
 * played out.
 *
 * Stand-in: only the flock lives. You and those on the rug or falling are
 * drawn where they are, at rest, and nothing plays out after an event.
 */
export class FieldDrawing {
  /** The frame, written over each time. */
  private readonly frame = createFrame();
  /** How the fuzzball being drawn is posed, written over for each. */
  private readonly pose = createPose();
  /** The moment being drawn, written over each time. */
  private moment: Moment | null = null;

  /** Takes an event of the field in, at the milliseconds of play it was heard at, to play out from there. */
  hear(_event: Readonly<FieldEvent>, _playMs: number): void {
    // Nothing plays out yet.
  }

  /** Forgets what earlier events set off, as another game comes on the board. */
  forget(): void {
    // Nothing is remembered yet.
  }

  /**
   * Returns what to draw of the field now, on a layout, by a feel: one frame,
   * written over by the next call.
   */
  draw(fieldFrame: FieldFrame, layout: CellFit, feel: Feel): Readonly<Frame> {
    const { frame, pose } = this;
    const { you, rug, flock, tumblers, over } = fieldFrame.field;
    const moment = (this.moment = momentOf(fieldFrame, feel, this.moment));
    const { share } = moment;
    clearFrame(frame);
    for (const { x, kind } of rug) {
      standAt(pose, x, RUG_MIDDLE);
      this.add(kind, layout);
    }
    standAt(pose, lerp(you.lastX, you.x, share), RUG_MIDDLE);
    if (!over) pose.face = "open";
    this.add("you", layout);
    if (flock !== null) {
      for (const sleeper of flock.sleepers) {
        poseSleeper(pose, sleeper, moment);
        this.add(sleeper.kind, layout);
      }
    }
    for (const { kind, x, y, lastX, lastY } of tumblers) {
      standAt(pose, lerp(lastX, x, share), lerp(lastY, y, share));
      this.add(kind, layout);
    }
    return frame;
  }

  /** Adds a fuzzball to the frame as it is posed, over those added before it. */
  private add(fuzzball: Fuzzball, layout: CellFit): void {
    addFuzzball(this.frame.fuzzballs, layout, fuzzball, this.pose);
  }
}
