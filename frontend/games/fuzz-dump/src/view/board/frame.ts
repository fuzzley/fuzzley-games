// Every place a frame holds is in device pixels on the canvas.

import { type Square, indexOf, squareOf } from "@fz/core/grid";
import { clamp } from "@fz/core/math";
import type { Shift } from "@fz/core/motion";
import { itemAt } from "@fz/core/records";
import type { PixelRect } from "@fz/phaser/layout";
import type { Point } from "@fz/phaser/shapes";
import { squaresOf } from "../../rules/clumps/clump";
import { type KindId, SHAPES } from "../../rules/clumps/shapes";
import { meterShare } from "../../rules/game/scoring";
import type { ShownGame } from "../../rules/game/shown";
import { COLUMNS, ROWS } from "../../rules/tray/tray";
import { eyesOffsetOf } from "../art/eyes";
import { FILLING_STATIC_ALPHA } from "../art/tray";
import { BOLT_FROM, boltShapeOf } from "../art/static";
import {
  type Eyes,
  type FrameName,
  LIFTS,
  type Lift,
  type Spark,
  eyesFrame,
  kindFrame,
} from "../art/frame_names";
import { AT_PEACE, type Mood, type Moods } from "../life/moods";
import type {
  EffectPart,
  TimelineSample,
  TrackSample,
} from "../timeline/sample";
import type { Look, Place } from "../timeline/timeline";
import { clumpFuzzballId } from "./clump_ids";
import type { BoardLayout, Rails } from "./layout";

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
      /** The shape it shows, its frame's `start` set at `from`. */
      readonly frame: FrameName;
      /** Where its line starts: on its row, at the art's {@link BOLT_FROM}, wherever its head set off from. */
      readonly from: Point;
      readonly to: Point;
      /**
       * As far as its head has come toward `to`, where the scene crops its
       * frame; behind `from` as it sets off, where no line shows yet.
       */
      readonly head: Point;
      readonly alpha: number;
    }
  | {
      readonly what: "spark";
      /** Which spark: the one at a bolt's head, or one over a full rail's top. */
      readonly spark: Spark;
      readonly at: Point;
      readonly alpha: number;
    }
  | {
      readonly what: "tuft";
      readonly at: Point;
      readonly kind: KindId;
      readonly turn: number;
      /** How large it is, 1 at its frame's own size. */
      readonly scale: number;
      readonly alpha: number;
    }
  | {
      readonly what: "score";
      readonly at: Point;
      readonly points: number;
      readonly alpha: number;
    }
  | {
      readonly what: "chain";
      readonly at: Point;
      /** The wave's place in its chain, written "×2". */
      readonly times: number;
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
  /**
   * Where the static stands in each rail: the rail's room from the floor up
   * as far as the rails are full, its round top inside it, in whole device
   * pixels; none high while the meter is empty.
   */
  readonly railStatic: Rails;
  /** How strong the static in the rails shows, from 0 to 1: dimmed while the meter fills, and whole once it is full. */
  readonly railStaticAlpha: number;
  /** Whether the rails spark, as they do once the meter is full: their knobs show full, and their sparks are among the effects. */
  readonly railsSpark: boolean;
  /** Every fuzzball to draw: those in the tray, those of the clump in play, and those a moment still moves. */
  readonly fuzzballs: readonly FuzzballDraw[];
  /** Every effect to draw: the moment's, and the sparks over full rails. */
  readonly effects: readonly EffectDraw[];
}

/** How many places the tray has, sky and all, which each tier of depth leaves room for. */
const PLACES = COLUMNS * ROWS;

/**
 * Where each sort of fuzzball draws among the others, the first depth of
 * its tier, a tier of {@link PLACES} each: those at rest under those a
 * moment moves, and the clump in play over both.
 */
const DEPTHS = { resting: 0, moving: PLACES, clump: 2 * PLACES } as const;

/** A gaze that looks nowhere, so a face's own look has the eyes. */
const STRAIGHT_OUT: Readonly<Shift> = { x: 0, y: 0 };

/**
 * How far below its square's middle a fuzzball's foot sits, in squares,
 * which stays where it rests as its mood stands it taller, as the design's
 * sketch draws it.
 */
const FOOT = 0.4;

/**
 * Where each spark over a full rail stands from the middle of the knob on
 * its top, in squares, out from the tray and up, as the design draws them
 * standing still.
 */
const RAIL_SPARK = { out: 0.22, up: 0.2 } as const;

/**
 * Returns the frame the scene draws: the board shaken as the moment has
 * it, the lanes under the clump in play lit, the rails as full as the
 * meter, their static dimmed until it is full and sparking once it is, and
 * every fuzzball of the tray and of the clump in play, and those the
 * moment moves out of the tray.
 */
export function frameOf({ game, layout, sample, moods }: FrameInput): Frame {
  const railFill = meterShare(game.static);
  const { rails } = layout;
  return {
    shift: sample.shake,
    lanesLit: lanesLitOf(game, sample),
    railFill,
    railStatic: {
      left: staticIn(rails.left, railFill),
      right: staticIn(rails.right, railFill),
    },
    railStaticAlpha: game.meterFull ? 1 : FILLING_STATIC_ALPHA,
    railsSpark: game.meterFull,
    fuzzballs: [
      ...trayFuzzballs(game, layout, sample, moods),
      ...clumpFuzzballs(game, layout, moods),
      ...movedOutFuzzballs(game, layout, sample),
    ],
    effects: [
      ...sample.parts.map((part) => effectDraw(part, layout)),
      ...(game.meterFull ? railSparks(layout) : []),
    ],
  };
}

/**
 * Returns what an effect under way shows as the scene draws it: the
 * sample's part, on the canvas, a bolt in its shape, its line from where
 * the art starts it on its row.
 */
function effectDraw(part: EffectPart, layout: BoardLayout): EffectDraw {
  switch (part.what) {
    case "bolt": {
      const { wave, row, flicker, alpha } = part;
      return {
        what: "bolt",
        frame: boltShapeOf(wave, row, flicker),
        from: canvasPointOf({ x: BOLT_FROM, y: part.from.y }, layout),
        to: canvasPointOf(part.to, layout),
        head: canvasPointOf(part.head, layout),
        alpha,
      };
    }
    case "spark":
      return { ...part, spark: "head", at: canvasPointOf(part.at, layout) };
    case "tuft":
    case "score":
    case "chain":
      return { ...part, at: canvasPointOf(part.at, layout) };
  }
}

/** Returns where a place on the board, in squares from the sky's top left, lies on the canvas. */
function canvasPointOf(place: Place, { squares, square }: BoardLayout): Point {
  return { x: squares.x + place.x * square, y: squares.y + place.y * square };
}

/** Returns the part of a rail's room its static fills, from the floor up, at a share of the rail's height, in whole device pixels. */
function staticIn(rail: PixelRect, fill: number): PixelRect {
  const height = Math.round(rail.height * fill);
  return { ...rail, y: rail.y + rail.height - height, height };
}

/** Returns the sparks over the rails' tops, one over each knob, out from the tray. */
function railSparks({ rails, square }: BoardLayout): readonly EffectDraw[] {
  const over = (rail: PixelRect, out: -1 | 1): EffectDraw => ({
    what: "spark",
    spark: "rail",
    at: {
      x: rail.x + rail.width / 2 + out * RAIL_SPARK.out * square,
      y: rail.y - RAIL_SPARK.up * square,
    },
    alpha: 1,
  });
  return [over(rails.left, -1), over(rails.right, 1)];
}

/**
 * Returns whether each column's lane is lit, from the left wall: those the
 * clump in play covers, whole columns from the rim to the floor, while no
 * moment moves a fuzzball and the game goes on.
 *
 * Only the lanes show where the clump will land: nothing is drawn where it
 * will come to rest (C19).
 */
function lanesLitOf(
  game: ShownGame,
  sample: TimelineSample,
): readonly boolean[] {
  const { clump } = game;
  const still = sample.tracks.size === 0 && !game.over;
  const columns = new Set(
    clump !== null && still ? squaresOf(clump).map(({ x }) => x) : [],
  );
  return Array.from({ length: COLUMNS }, (_, column) => columns.has(column));
}

/**
 * Returns each fuzzball of the tray as the scene draws it, in the tray's
 * order: as the moment under way moves it, in its face there, or at rest
 * in its square, as its mood has it.
 */
function trayFuzzballs(
  game: ShownGame,
  layout: BoardLayout,
  sample: TimelineSample,
  moods: Moods,
): readonly FuzzballDraw[] {
  const draws: FuzzballDraw[] = [];
  game.tray.forEach((cell, index) => {
    if (cell === null) return;
    const track = sample.tracks.get(cell.id);
    const { id, kind } = cell;
    if (track) {
      draws.push(movedDraw(id, track, index, layout));
      return;
    }
    const mood = moods.get(id) ?? AT_PEACE;
    const look = restingAt(squareOf(index, COLUMNS), mood);
    draws.push(
      drawOf({ id, kind, depth: DEPTHS.resting + index }, look, mood, layout),
    );
  });
  return draws;
}

/**
 * Returns each fuzzball of the clump in play as the scene draws it, in its
 * shape's order, each in its square under the id of its place there, as
 * its mood has it; none where no clump is in play.
 */
function clumpFuzzballs(
  game: ShownGame,
  layout: BoardLayout,
  moods: Moods,
): readonly FuzzballDraw[] {
  const { clump } = game;
  if (clump === null) return [];
  const { kind } = SHAPES[clump.shape];
  return squaresOf(clump).map((square, place) => {
    const id = clumpFuzzballId(place);
    const mood = moods.get(id) ?? AT_PEACE;
    const look = restingAt(square, mood);
    return drawOf(
      { id, kind, depth: DEPTHS.clump + place },
      look,
      mood,
      layout,
    );
  });
}

/**
 * Returns each fuzzball the moment moves that is no longer in the tray, as
 * a wave's cleared fuzzballs are while they hop off, as the scene draws it:
 * in its own kind, where the moment has it and in its face there, among
 * those it moves by the square it is over.
 */
function movedOutFuzzballs(
  game: ShownGame,
  layout: BoardLayout,
  sample: TimelineSample,
): readonly FuzzballDraw[] {
  const inTray = new Set(game.tray.map((cell) => cell?.id));
  const draws: FuzzballDraw[] = [];
  for (const [id, track] of sample.tracks) {
    if (inTray.has(id)) continue;
    const over = {
      x: clamp(Math.floor(track.look.x), 0, COLUMNS - 1),
      y: clamp(Math.floor(track.look.y), 0, ROWS - 1),
    };
    draws.push(movedDraw(id, track, indexOf(over, COLUMNS), layout));
  }
  return draws;
}

/** Returns a fuzzball a moment moves as the scene draws it, in its kind, look and face there, among the others by the tray's place given. */
function movedDraw(
  id: number,
  { kind, look, face }: TrackSample,
  index: number,
  layout: BoardLayout,
): FuzzballDraw {
  const who = { id, kind, depth: DEPTHS.moving + index };
  return drawOf(who, look, { face, gaze: STRAIGHT_OUT }, layout);
}

/**
 * Returns the look of a fuzzball at rest in a square as its mood has it:
 * standing taller about its foot, risen off its square, and its fur
 * lifted.
 */
function restingAt(square: Square, mood: Mood): Look {
  return {
    x: square.x + 0.5,
    y: square.y + 0.5 - mood.stretch * FOOT - mood.rise,
    scaleX: 1,
    scaleY: 1 + mood.stretch,
    turn: 0,
    alpha: 1,
    lift: mood.lift,
  };
}

/** Names a fuzzball to draw: its id, its kind and its depth among the others. */
interface Who {
  readonly id: number;
  readonly kind: KindId;
  readonly depth: number;
}

/** Holds the face a fuzzball shows and where it gazes, from -1 to 1 each way. */
interface Looking {
  readonly face: Eyes;
  readonly gaze: Readonly<Shift>;
}

/**
 * Returns a fuzzball as the scene draws it, from its look, its place in
 * squares from the top left of the sky, and the face and gaze it looks
 * with.
 */
function drawOf(
  { id, kind, depth }: Who,
  look: Look,
  looking: Looking,
  layout: BoardLayout,
): FuzzballDraw {
  const eyes = eyesOffsetOf(kind, looking.gaze, looking.face);
  return {
    id,
    body: kindFrame(kind, coatOf(look.lift)),
    eyes: eyesFrame(looking.face),
    look: { x: eyes.x * layout.square, y: eyes.y * layout.square },
    ...canvasPointOf(look, layout),
    scaleX: look.scaleX,
    scaleY: look.scaleY,
    turn: look.turn,
    alpha: look.alpha,
    depth,
  };
}

/**
 * Returns the coat a body shows at a lift, from 0 to 1: the one whose lift
 * is nearest, the higher at a tie, so on end from half lifted.
 *
 * It takes the coats as spread evenly from 0 at rest to 1 on end in
 * `LIFTS`' order, as the art draws their fur.
 */
function coatOf(lift: number): Lift {
  return itemAt(LIFTS, Math.round(clamp(lift, 0, 1) * (LIFTS.length - 1)));
}
