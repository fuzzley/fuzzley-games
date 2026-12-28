import type { CellFit } from "@fz/phaser/layout";
import type { FieldEvent } from "../../rules/field/events";
import type { FieldView } from "../../rules/field/field";
import type { Fuzzball } from "../art/fuzzballs";
import { Effects } from "../effects/effects";
import type { Feel } from "../feel";
import { poseSleeper } from "../life/flock_life";
import { Landings, comeOver, isComingOver } from "../life/landings";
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
  /** Where the tumblers were last drawn as they fell. */
  private landings = new Landings();
  /** What plays out after the events heard so far. */
  private effects = new Effects(this.landings);
  /** You, as you have leaned and sagged so far. */
  private you = new YourLife();

  /** Takes an event of the field in, at the milliseconds of play it was heard at, to play out from there. */
  hear(event: Readonly<FieldEvent>, playMs: number): void {
    if (event.kind === "over") this.endedAt = playMs;
    if (event.kind === "land") this.landings.land(event.x);
    this.effects.hear(event, playMs);
  }

  /** Forgets how you leaned and sagged, who was falling and what earlier events set off, as another game comes on the board. */
  forget(): void {
    this.endedAt = -Infinity;
    this.landings = new Landings();
    this.effects = new Effects(this.landings);
    this.you = new YourLife();
  }

  /**
   * Returns what to draw of the field now, on a layout, by a feel: one frame,
   * written over by the next call.
   */
  draw(fieldFrame: FieldFrame, layout: CellFit, feel: Feel): Readonly<Frame> {
    const { frame, pose, landings } = this;
    const { field } = fieldFrame;
    const moment = (this.moment = momentOf(
      fieldFrame,
      feel,
      this.endedAt,
      this.moment,
    ));
    clearFrame(frame);
    this.addRug(field, layout, moment, false);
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
      landings.follow(tumbler, pose, moment);
      this.add(tumbler.kind, layout);
    }
    // Over you still, as while they fell, until they are in their places.
    this.addRug(field, layout, moment, true);
    for (const yawn of field.yawns) addYawn(frame.yawns, layout, yawn, moment);
    for (const spark of field.sparks) {
      addSpark(frame.sparks, layout, spark, moment);
    }
    this.effects.addTo(frame, layout, pose, moment);
    return frame;
  }

  /** Adds those on the rug to the frame: those still coming over to their places, or all the others. */
  private addRug(
    { rug, you }: FieldView,
    layout: CellFit,
    moment: Moment,
    comingOver: boolean,
  ): void {
    for (const napper of rug) {
      const fall = this.landings.fallTo(napper.x);
      if (isComingOver(fall, moment) !== comingOver) continue;
      poseNapper(this.pose, napper, you.x, moment);
      comeOver(this.pose, fall, moment);
      this.add(napper.kind, layout);
    }
  }

  /** Adds a fuzzball to the frame as it is posed, over those added before it. */
  private add(fuzzball: Fuzzball, layout: CellFit): void {
    addFuzzball(this.frame.fuzzballs, layout, fuzzball, this.pose);
  }
}
