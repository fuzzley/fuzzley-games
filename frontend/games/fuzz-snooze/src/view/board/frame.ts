import type { Shift } from "@fz/core/motion";
import type { FieldView } from "../../rules/field/field";
import type { BodyFrame, EyesFrame, SpriteFrame } from "../art/frame_names";
import { Drawn } from "./drawn";

/** Describes the field between one step and the next, as the shell hands it to be drawn. */
export interface FieldFrame {
  /** The field as of its last step. */
  readonly field: FieldView;
  /** How far the field is from its last step to its next, from 0 to 1. */
  readonly alpha: number;
  /** How long the game has played, in milliseconds, which only a pause stops: a wait and the end don't. Every effect and breath goes by it, but a sleeper's rock, a tumbler's turn and a yawn's wobble go by their own steps, and stop with them. */
  readonly playMs: number;
}

/**
 * Describes a fuzzball as a frame draws it, each length in the canvas's
 * device pixels: its body, and its eyes over it, which keep their place on
 * the body as it is stretched and turned.
 */
export interface FuzzballDraw {
  /** Where its body's middle is, across. */
  x: number;
  /** Where its body's middle is, down. */
  y: number;
  /** How far it is stretched across, 1 at its frames' own size, which `BodyFrame` gives in widths. */
  scaleX: number;
  /** How far it is stretched down. */
  scaleY: number;
  /** How far it is turned about its middle, in radians clockwise. */
  turn: number;
  /** How opaque it is, from 0 to 1. */
  alpha: number;
  /** The frame its body shows. */
  body: BodyFrame;
  /** The frame its eyes show. */
  eyes: EyesFrame;
  /** How far its eyes sit off its body's middle across, before it is stretched and turned. */
  lookX: number;
  /** How far its eyes sit off its body's middle down, before it is stretched and turned. */
  lookY: number;
}

/** Describes a spark, a yawn, a tuft or a ring as a frame draws it, each length in the canvas's device pixels. */
export interface SpriteDraw {
  /** The frame it shows. */
  frame: SpriteFrame;
  /** Where its middle is, across. */
  x: number;
  /** Where its middle is, down. */
  y: number;
  /** How far it is stretched across, 1 at its frame's own size, which `MARKS` and `SpriteFrame` give in widths. */
  scaleX: number;
  /** How far it is stretched down. */
  scaleY: number;
  /** How opaque it is, from 0 to 1. */
  alpha: number;
}

/** Describes a corner of a bolt, in the canvas's device pixels. */
export interface BoltCorner {
  x: number;
  y: number;
}

/** Describes a bolt of static as a frame draws it: one line through its corners, in the palette's static. */
export interface BoltDraw {
  /** Its corners, from where static sets out to where it strikes, two at the least, which its writer clears of an older frame's first. */
  readonly corners: Drawn<BoltCorner>;
  /** How wide its line is, in device pixels. */
  width: number;
  /** How opaque it is, from 0 to 1. */
  alpha: number;
}

/**
 * Describes all a frame draws over the sky and the rug, back to front, each
 * list over those before it; written over in place, so a steady frame makes
 * nothing.
 */
export interface Frame {
  /** Every fuzzball, each over those before it, eyes and all: those lying on the rug, you, the flock, those falling, those that have landed and are coming over to their places on the rug, and those floating off. */
  readonly fuzzballs: Drawn<FuzzballDraw>;
  /** The yawns, and the puffs of one. */
  readonly yawns: Drawn<SpriteDraw>;
  /** Your sparks. */
  readonly sparks: Drawn<SpriteDraw>;
  readonly tufts: Drawn<SpriteDraw>;
  /** The rings where one wakes, stirs or lands, and where a yawn pops. */
  readonly rings: Drawn<SpriteDraw>;
  readonly bolts: Drawn<BoltDraw>;
  /** How far the sky is shaken, in device pixels, 0 both ways at rest. */
  readonly shift: Shift;
}

/** Returns a frame that draws nothing. */
export function createFrame(): Frame {
  return {
    fuzzballs: new Drawn(blankFuzzball),
    yawns: new Drawn(() => blankSprite("yawn")),
    sparks: new Drawn(() => blankSprite("spark")),
    tufts: new Drawn(() => blankSprite("tuft-light")),
    rings: new Drawn(() => blankSprite("ring")),
    bolts: new Drawn(blankBolt),
    shift: { x: 0, y: 0 },
  };
}

/** Empties a frame, as the next is written over it. */
export function clearFrame(frame: Frame): void {
  frame.fuzzballs.clear();
  frame.yawns.clear();
  frame.sparks.clear();
  frame.tufts.clear();
  frame.rings.clear();
  frame.bolts.clear();
  frame.shift.x = 0;
  frame.shift.y = 0;
}

/** Returns a record of a fuzzball, before its writer sets it. */
function blankFuzzball(): FuzzballDraw {
  return {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    turn: 0,
    alpha: 1,
    body: "you-0",
    eyes: "eyes-rest",
    lookX: 0,
    lookY: 0,
  };
}

/** Returns a record of a sprite that shows a frame, before its writer sets it. */
function blankSprite(frame: SpriteFrame): SpriteDraw {
  return { frame, x: 0, y: 0, scaleX: 1, scaleY: 1, alpha: 1 };
}

/** Returns a record of a bolt, before its writer sets it. */
function blankBolt(): BoltDraw {
  return { corners: new Drawn(() => ({ x: 0, y: 0 })), width: 0, alpha: 1 };
}
