import { lerp } from "@fz/core/math";
import type { CellFit } from "@fz/phaser/layout";
import type { FieldEvent } from "../../rules/field/events";
import type { Moving } from "../../rules/field/moving";
import { RUG_MIDDLE } from "../../rules/field/sky";
import { FACES, type Face, bodyFrameOf } from "../art/frame_names";
import type { Fuzzball } from "../art/fuzzballs";
import type { Feel } from "../feel";
import { type FieldFrame, type Frame, clearFrame, createFrame } from "./frame";
import { acrossOf, downOf } from "./layout";

/**
 * Works out all a frame draws of the field: where each thing is between two
 * steps, how each fuzzball looks and moves, and what plays out after an
 * event.
 *
 * It is handed each event once, and remembers what it set off until that has
 * played out.
 *
 * Stand-in: it draws each fuzzball where it is, at rest, and nothing after
 * an event.
 */
export class FieldDrawing {
  /** The frame, written over each time. */
  private readonly frame = createFrame();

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
  draw(
    { field, alpha }: FieldFrame,
    layout: CellFit,
    _feel: Feel,
  ): Readonly<Frame> {
    clearFrame(this.frame);
    for (const { x, kind } of field.rug) {
      this.addFuzzball(kind, "asleep", layout, x, RUG_MIDDLE);
    }
    const { you } = field;
    this.addFuzzball(
      "you",
      field.over ? "asleep" : "open",
      layout,
      lerp(you.lastX, you.x, alpha),
      RUG_MIDDLE,
    );
    for (const sleeper of field.flock?.sleepers ?? []) {
      this.addMoving(sleeper.kind, sleeper, layout, alpha);
    }
    for (const tumbler of field.tumblers) {
      this.addMoving(tumbler.kind, tumbler, layout, alpha);
    }
    return this.frame;
  }

  /** Adds a sleeper, asleep, between its last place and its place. */
  private addMoving(
    kind: Fuzzball,
    { x, y, lastX, lastY }: Readonly<Moving>,
    layout: CellFit,
    alpha: number,
  ): void {
    const across = lerp(lastX, x, alpha);
    this.addFuzzball(kind, "asleep", layout, across, lerp(lastY, y, alpha));
  }

  /** Adds a fuzzball at rest, at a place on the sky, over those added before it. */
  private addFuzzball(
    fuzzball: Fuzzball,
    face: Face,
    layout: CellFit,
    x: number,
    y: number,
  ): void {
    const depth = this.frame.fuzzballs.count;
    const draw = this.frame.fuzzballs.add();
    draw.x = acrossOf(layout, x);
    draw.y = downOf(layout, y);
    draw.scaleX = 1;
    draw.scaleY = 1;
    draw.turn = 0;
    draw.alpha = 1;
    draw.depth = depth;
    draw.body = bodyFrameOf(fuzzball, 0);
    draw.eyes = FACES[face];
    draw.lookX = 0;
    draw.lookY = 0;
  }
}
