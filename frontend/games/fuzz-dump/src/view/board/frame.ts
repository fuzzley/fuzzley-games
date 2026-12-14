// Every place a frame holds is in device pixels on the canvas.

import { clamp } from "@fz/core/math";
import type { Shift } from "@fz/core/motion";
import { itemAt } from "@fz/core/records";
import type { PixelRect } from "@fz/phaser/layout";
import type { Point } from "@fz/phaser/shapes";
import { turnedCellsOf } from "../../rules/clumps/clump";
import { KIND_IDS, type KindId, SHAPES } from "../../rules/clumps/shapes";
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
import type { Place } from "../timeline/timeline";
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

/** Returns the frame the scene draws for one game alone, as a fresh book writes it. */
export function frameOf({ game, layout, sample, moods }: FrameInput): Frame {
  return new FrameBook().write(game, layout, sample, moods);
}

/** Describes a record as the book writes it over, each field writable. */
type Writable<T> = { -readonly [K in keyof T]: T[K] };

/** Describes a fuzzball's draw the book holds, written over in place. */
type HeldDraw = Writable<FuzzballDraw> & { readonly look: Shift };

/** The gaze of a fuzzball a moment moves, which looks nowhere, so its face's own look has its eyes. */
const STRAIGHT_OUT: Readonly<Shift> = { x: 0, y: 0 };

/** Describes what a held draw's eyes were last worked out from, so they are worked out again only where that changes. */
interface EyesFrom {
  kind: KindId | null;
  face: Eyes;
  gazeX: number;
  gazeY: number;
  square: number;
}

/** Describes the frame the book holds, written over in place. */
interface HeldFrame {
  shift: Readonly<Shift>;
  readonly lanesLit: boolean[];
  railFill: number;
  readonly railStatic: {
    readonly left: Writable<PixelRect>;
    readonly right: Writable<PixelRect>;
  };
  railStaticAlpha: number;
  railsSpark: boolean;
  readonly fuzzballs: HeldDraw[];
  readonly effects: EffectDraw[];
}

/** Describes a spark over a full rail the book holds, written over in place. */
interface HeldSpark {
  readonly what: "spark";
  readonly spark: "rail";
  readonly at: Writable<Point>;
  readonly alpha: number;
}

/**
 * Holds the frame the scene draws, written over in place frame by frame,
 * with a draw for each fuzzball made once and kept, so a frame with no
 * moment under way makes nothing but where a fuzzball's eyes move.
 */
export class FrameBook {
  /** The frame, written over in place. */
  private readonly held: HeldFrame = {
    shift: { x: 0, y: 0 },
    lanesLit: Array.from({ length: COLUMNS }, () => false),
    railFill: 0,
    railStatic: {
      left: { x: 0, y: 0, width: 0, height: 0 },
      right: { x: 0, y: 0, width: 0, height: 0 },
    },
    railStaticAlpha: 1,
    railsSpark: false,
    fuzzballs: [],
    effects: [],
  };
  /** A draw for each fuzzball the board has drawn at once, made as first needed and kept. */
  private readonly draws: HeldDraw[] = [];
  /** What each kept draw's eyes were last worked out from, by its place among the draws. */
  private readonly eyesFrom: EyesFrom[] = [];
  /** The sparks over the rails' tops, over the left and the right. */
  private readonly sparks: readonly [HeldSpark, HeldSpark] = [
    { what: "spark", spark: "rail", at: { x: 0, y: 0 }, alpha: 1 },
    { what: "spark", spark: "rail", at: { x: 0, y: 0 }, alpha: 1 },
  ];
  /** The ids of the fuzzballs in the tray, while a moment moves some. */
  private readonly inTray = new Set<number>();

  /** The frame as last written: the same frame each time, written over in place. */
  get frame(): Frame {
    return this.held;
  }

  /**
   * Works the frame out anew into the one the book holds, and returns it,
   * the same frame each time: the board shaken as the moment has it, the
   * lanes under the clump in play lit, the rails as full as the meter,
   * their static dimmed until it is full and sparking once it is, and
   * every fuzzball of the tray and of the clump in play, and those the
   * moment moves out of the tray.
   */
  write(
    game: ShownGame,
    layout: BoardLayout,
    sample: TimelineSample,
    moods: Moods,
  ): Frame {
    const frame = this.held;
    const railFill = meterShare(game.static);
    frame.shift = sample.shake;
    this.lightLanes(game, sample);
    frame.railFill = railFill;
    staticIn(layout.rails.left, railFill, frame.railStatic.left);
    staticIn(layout.rails.right, railFill, frame.railStatic.right);
    frame.railStaticAlpha = game.meterFull ? 1 : FILLING_STATIC_ALPHA;
    frame.railsSpark = game.meterFull;
    frame.fuzzballs.length = 0;
    this.writeInTray(game, layout, sample, moods);
    this.writeClump(game, layout, moods);
    this.writeMovedOut(game, layout, sample);
    frame.effects.length = 0;
    for (const part of sample.parts) {
      frame.effects.push(effectDraw(part, layout));
    }
    if (game.meterFull) this.writeRailSparks(layout);
    return frame;
  }

  /**
   * Lights each column's lane, from the left wall: those the clump in play
   * covers, whole columns from the rim to the floor, while no moment moves
   * a fuzzball and the game goes on.
   *
   * Only the lanes show where the clump will land: nothing is drawn where
   * it will come to rest (C19).
   */
  private lightLanes(game: ShownGame, sample: TimelineSample): void {
    const { lanesLit } = this.held;
    lanesLit.fill(false);
    const { clump } = game;
    if (clump === null || sample.tracks.size > 0 || game.over) return;
    for (const cell of turnedCellsOf(clump)) {
      const x = clump.at.x + cell.x;
      if (x >= 0 && x < COLUMNS) lanesLit[x] = true;
    }
  }

  /**
   * Writes each fuzzball of the tray as the scene draws it, in the tray's
   * order: as the moment under way moves it, in its face there, or at rest
   * in its square, as its mood has it: standing taller about its foot, and
   * risen off its square.
   */
  private writeInTray(
    game: ShownGame,
    layout: BoardLayout,
    sample: TimelineSample,
    moods: Moods,
  ): void {
    const { tray } = game;
    for (let index = 0; index < tray.length; index++) {
      const cell = itemAt(tray, index);
      if (cell === null) continue;
      const { id, kind } = cell;
      const track = sample.tracks.get(id);
      if (track) {
        this.writeMoved(id, track, index, layout);
        continue;
      }
      const mood = moods.get(id) ?? AT_PEACE;
      const x = index % COLUMNS;
      const y = (index - x) / COLUMNS;
      this.writeResting(id, kind, x, y, DEPTHS.resting + index, mood, layout);
    }
  }

  /**
   * Writes each fuzzball of the clump in play as the scene draws it, in its
   * shape's order, each in its square under the id of its place there, as
   * its mood has it; none where no clump is in play.
   */
  private writeClump(game: ShownGame, layout: BoardLayout, moods: Moods): void {
    const { clump } = game;
    if (clump === null) return;
    const { kind } = SHAPES[clump.shape];
    const cells = turnedCellsOf(clump);
    for (let place = 0; place < cells.length; place++) {
      const cell = itemAt(cells, place);
      const id = clumpFuzzballId(place);
      const mood = moods.get(id) ?? AT_PEACE;
      const x = clump.at.x + cell.x;
      const y = clump.at.y + cell.y;
      this.writeResting(id, kind, x, y, DEPTHS.clump + place, mood, layout);
    }
  }

  /**
   * Writes each fuzzball the moment moves that is no longer in the tray, as
   * a wave's cleared fuzzballs are while they hop off, as the scene draws
   * it: in its own kind, where the moment has it and in its face there,
   * among those it moves by the square it is over.
   */
  private writeMovedOut(
    game: ShownGame,
    layout: BoardLayout,
    sample: TimelineSample,
  ): void {
    if (sample.tracks.size === 0) return;
    const { inTray } = this;
    inTray.clear();
    for (const cell of game.tray) {
      if (cell !== null) inTray.add(cell.id);
    }
    for (const [id, track] of sample.tracks) {
      if (inTray.has(id)) continue;
      const x = clamp(Math.floor(track.look.x), 0, COLUMNS - 1);
      const y = clamp(Math.floor(track.look.y), 0, ROWS - 1);
      this.writeMoved(id, track, y * COLUMNS + x, layout);
    }
  }

  /** Writes a fuzzball a moment moves as the scene draws it, in its kind, look and face there, among the others by the tray's place given. */
  private writeMoved(
    id: number,
    { kind, look, face }: TrackSample,
    index: number,
    layout: BoardLayout,
  ): void {
    const draw = this.nextDraw(kind, face, STRAIGHT_OUT, layout.square);
    draw.id = id;
    draw.body = kindFrame(kind, coatOf(look.lift));
    draw.eyes = eyesFrame(face);
    draw.x = layout.squares.x + look.x * layout.square;
    draw.y = layout.squares.y + look.y * layout.square;
    draw.scaleX = look.scaleX;
    draw.scaleY = look.scaleY;
    draw.turn = look.turn;
    draw.alpha = look.alpha;
    draw.depth = DEPTHS.moving + index;
  }

  /** Writes a fuzzball at rest in a square as the scene draws it, in its coat at rest, as its mood has it: standing taller about its foot, and risen off its square. */
  private writeResting(
    id: number,
    kind: KindId,
    x: number,
    y: number,
    depth: number,
    mood: Mood,
    layout: BoardLayout,
  ): void {
    const { face, gaze } = mood;
    const draw = this.nextDraw(kind, face, gaze, layout.square);
    draw.id = id;
    draw.body = kindFrame(kind, "rest");
    draw.eyes = eyesFrame(face);
    draw.x = layout.squares.x + (x + 0.5) * layout.square;
    draw.y =
      layout.squares.y +
      (y + 0.5 - mood.stretch * FOOT - mood.rise) * layout.square;
    draw.scaleX = 1;
    draw.scaleY = 1 + mood.stretch;
    draw.turn = 0;
    draw.alpha = 1;
    draw.depth = depth;
  }

  /**
   * Returns the next draw of the frame, its eyes off its body's middle as a
   * kind's look in a face and a gaze has them, so many device pixels to a
   * square, worked out again only where those changed since it was last
   * written.
   */
  private nextDraw(
    kind: KindId,
    face: Eyes,
    gaze: Readonly<Shift>,
    square: number,
  ): HeldDraw {
    const { fuzzballs } = this.held;
    const place = fuzzballs.length;
    if (place === this.draws.length) {
      this.draws.push(blankDraw());
      this.eyesFrom.push({ kind: null, face, gazeX: 0, gazeY: 0, square });
    }
    const draw = itemAt(this.draws, place);
    const from = itemAt(this.eyesFrom, place);
    if (
      from.kind !== kind ||
      from.face !== face ||
      from.gazeX !== gaze.x ||
      from.gazeY !== gaze.y ||
      from.square !== square
    ) {
      const eyes = eyesOffsetOf(kind, gaze, face);
      draw.look.x = eyes.x * square;
      draw.look.y = eyes.y * square;
      from.kind = kind;
      from.face = face;
      from.gazeX = gaze.x;
      from.gazeY = gaze.y;
      from.square = square;
    }
    fuzzballs.push(draw);
    return draw;
  }

  /** Writes the sparks over the rails' tops, one over each knob, out from the tray. */
  private writeRailSparks({ rails, square }: BoardLayout): void {
    const [left, right] = this.sparks;
    sparkOver(rails.left, -1, square, left);
    sparkOver(rails.right, 1, square, right);
    this.held.effects.push(left, right);
  }
}

/** Returns a draw with nothing written yet, to be written over. */
function blankDraw(): HeldDraw {
  return {
    id: 0,
    body: kindFrame(itemAt(KIND_IDS, 0), "rest"),
    eyes: eyesFrame("rest"),
    look: { x: 0, y: 0 },
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    turn: 0,
    alpha: 1,
    depth: 0,
  };
}

/** Writes where a spark over a rail's top stands, over the middle of its knob, out from the tray one way or the other. */
function sparkOver(
  rail: PixelRect,
  out: -1 | 1,
  square: number,
  spark: HeldSpark,
): void {
  spark.at.x = rail.x + rail.width / 2 + out * RAIL_SPARK.out * square;
  spark.at.y = rail.y - RAIL_SPARK.up * square;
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

/** Writes the part of a rail's room its static fills, from the floor up, at a share of the rail's height, in whole device pixels. */
function staticIn(
  rail: PixelRect,
  fill: number,
  into: Writable<PixelRect>,
): void {
  const height = Math.round(rail.height * fill);
  into.x = rail.x;
  into.y = rail.y + rail.height - height;
  into.width = rail.width;
  into.height = height;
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
