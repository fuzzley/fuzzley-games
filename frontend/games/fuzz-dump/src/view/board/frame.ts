// Every place a frame holds is in device pixels on the canvas.

import { squareOf } from "@fz/core/grid";
import type { Shift } from "@fz/core/motion";
import type { Point } from "@fz/phaser/shapes";
import type { KindId } from "../../rules/clumps/shapes";
import type { ShownGame } from "../../rules/game/shown";
import { COLUMNS, SKY_ROWS } from "../../rules/tray/tray";
import { type FrameName, eyesFrame, kindFrame } from "../art/frame_names";
import { AT_PEACE, type Moods } from "../life/moods";
import type { TimelineSample } from "../timeline/sample";
import type { BoardLayout } from "./layout";

/** Describes what a frame is worked out from. */
export interface FrameInput {
  readonly game: ShownGame;
  readonly layout: BoardLayout;
  /**
   * The moment under way, the latest record's timeline sampled at the
   * frame's time; the clump in play's own short motions (C5) are no
   * timeline, and are not in it.
   */
  readonly sample: TimelineSample;
  readonly moods: Moods;
}

/** Describes a fuzzball as the scene draws it. */
export interface FuzzballDraw {
  /**
   * Its id (C18); a fuzzball of the clump in play, which has none till it
   * rests, is drawn under `clumpFuzzballId()` of its place among its
   * shape's cells.
   */
  readonly id: number;
  /** Its body's frame, its kind in its coat at rest or on end, as its lift has it. */
  readonly body: FrameName;
  readonly eyes: FrameName;
  /** How far its eyes sit off its body's middle, in device pixels. */
  readonly look: Readonly<Shift>;
  /** Its middle, in device pixels on the canvas. */
  readonly x: number;
  readonly y: number;
  readonly scaleX: number;
  readonly scaleY: number;
  /** Its turn, in radians clockwise. */
  readonly turn: number;
  /** How opaque it is, from 0 to 1. */
  readonly alpha: number;
  /** Where it draws among the others: a greater depth over a lesser. */
  readonly depth: number;
}

/** Describes an effect as the scene draws it, each place in device pixels on the canvas. */
export type EffectDraw =
  | {
      readonly what: "bolt";
      readonly from: Point;
      readonly to: Point;
      readonly alpha: number;
    }
  | { readonly what: "spark"; readonly at: Point; readonly alpha: number }
  | {
      readonly what: "tuft";
      readonly at: Point;
      readonly kind: KindId;
      readonly turn: number;
      readonly alpha: number;
    }
  | {
      readonly what: "score";
      readonly at: Point;
      readonly points: number;
      readonly alpha: number;
    };

/** Describes everything the scene draws of the board at one time. */
export interface Frame {
  /** How far the board is shifted from where it rests by a shake, in device pixels. */
  readonly shift: Readonly<Shift>;
  /** Whether each column's lane is lit, from the left wall, as the clump in play lights them. */
  readonly lanesLit: readonly boolean[];
  /** How full the rails are, from 0 to 1, as the meter is. */
  readonly railFill: number;
  /** Whether the rails spark, as they do once the meter is full. */
  readonly railsSpark: boolean;
  /** Every fuzzball to draw: those in the tray, those of the clump in play, and those a moment still moves. */
  readonly fuzzballs: readonly FuzzballDraw[];
  readonly effects: readonly EffectDraw[];
}

/** Returns the id a fuzzball of the clump in play is drawn under, by its place among its shape's cells, from 0. */
export function clumpFuzzballId(place: number): number {
  return -1 - place;
}

/**
 * Returns the frame the scene draws.
 *
 * Stand-in (V1): the tray's fuzzballs alone, each at rest in its square, in
 * its mood's face and its fur at rest, no lane lit, the rails empty, and
 * nothing moving.
 */
export function frameOf({ game, layout, moods }: FrameInput): Frame {
  const { tray, square } = layout;
  const fuzzballs: FuzzballDraw[] = [];
  game.tray.forEach((cell, index) => {
    if (cell === null) return;
    const { x, y } = squareOf(index, COLUMNS);
    fuzzballs.push({
      id: cell.id,
      body: kindFrame(cell.kind, "rest"),
      eyes: eyesFrame((moods.get(cell.id) ?? AT_PEACE).face),
      look: { x: 0, y: 0 },
      x: tray.x + (x + 0.5) * square,
      y: tray.y + (y - SKY_ROWS + 0.5) * square,
      scaleX: 1,
      scaleY: 1,
      turn: 0,
      alpha: 1,
      depth: index,
    });
  });
  return {
    shift: { x: 0, y: 0 },
    lanesLit: Array.from({ length: COLUMNS }, () => false),
    railFill: 0,
    railsSpark: false,
    fuzzballs,
    effects: [],
  };
}
