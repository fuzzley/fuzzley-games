// The moment a tap plays as, built from its Change before it plays: a track
// for each part of the stage (the fuzzball's body, its fur, each slot's
// thing, each clinger, each room spot's thing and each thing in the air),
// the eyes' faces and gaze, the fur's charge and trim, the effects it
// spawns and the sounds it cues, each at a time in milliseconds from the
// tap, and when it is over. The scene samples it at each frame's time into
// records it keeps, so a frame is a time, the same on every run. A part's
// places are in the design's units: a fuzzball's for the fuzzball and what
// it wears, its body 100 across its radius about its middle, y down; a
// room's for a spot's thing, the room 400 a side about its middle.

import type { Key as CoreKey } from "@fz/core/keyframes";
import type { DyeId } from "../../rules/catalog/dyes";
import type { AnswerEffect } from "../../rules/catalog/room_things";
import type { WornSlot } from "../../rules/catalog/slots";
import type { SpotId } from "../../rules/catalog/spots";
import type { Decor } from "../../rules/house/decor";
import type { Look, Worn } from "../../rules/look/look";
import type { View } from "../art/drawing";
import type { Face } from "../art/faces";
import type { SoundName } from "../sounds/sounds";

/** Every easing a key moves by, the sketch's: a straight line, out, in, in and out, a rise that falls back, a wobble that dies away, a spring that settles past its end and back, and a wobble that swings twice, as a clinger's. */
export const EASINGS = [
  "linear",
  "out",
  "in",
  "inOut",
  "bump",
  "wobble",
  "settle",
  "wobbleTwice",
] as const satisfies readonly string[];

/** An easing, such as "settle". */
export type Easing = (typeof EASINGS)[number];

/** Describes a number of a part moving, from wherever it stands as the key starts, by one of the sketch's easings. */
export type Key = CoreKey<Easing>;

/**
 * Every number of a part a track moves: how far it is moved across and
 * down, its scale, its height and its width each as a share, its turn in
 * degrees clockwise, and how far it has faded, from 0, shown, to 1, gone.
 *
 * The fuzzball's body alone keeps its size as it squashes: its width is
 * its widen over the square root of its squash, as the design's dollSvg()
 * draws it. Any other part's squash and widen are its height and its width
 * and nothing more, as a room thing bounces.
 */
export const CHANNELS = [
  "x",
  "y",
  "scale",
  "squash",
  "widen",
  "turn",
  "fade",
] as const satisfies readonly string[];

/** A number of a part a track moves, such as "squash". */
export type Channel = (typeof CHANNELS)[number];

/** Every number of a part at rest: in its place, at its size, unsquashed, unwidened, unturned and shown. */
export const AT_REST = {
  x: 0,
  y: 0,
  scale: 1,
  squash: 1,
  widen: 1,
  turn: 0,
  fade: 0,
} as const satisfies Readonly<Record<Channel, number>>;

/** Describes the keys of each number of a part a track moves, in the order they start, a number with none standing at rest. */
export type Track = Readonly<Partial<Record<Channel, readonly Key[]>>>;

/** The point a room spot's thing turns and scales about: its middle, or the middle of its top edge or its bottom one, as a thing hung swings and one on the floor rocks. */
export type Pivot = "middle" | "top" | "bottom";

/** Describes how a room spot's thing moves: its keys, and the point it turns and scales about. */
export interface SpotTrack {
  readonly about: Pivot;
  readonly keys: Track;
}

/**
 * Describes a thing in the air, flying to the fuzzball or home to its tile:
 * what it is, from when it shows until it is gone, and its track about its
 * place worn.
 *
 * Its track moves it as a thing worn is shifted, about where it is drawn
 * worn: across and down from there, its turn added to the one it is worn
 * at and its scale times the one it is drawn at, as a clinger's 1.5.
 */
export interface Flying {
  readonly thing: Worn;
  readonly fromMs: number;
  readonly untilMs: number;
  readonly keys: Track;
}

/** Describes the fuzzball's eyes taking a face at a time. */
export interface FaceAt {
  readonly atMs: number;
  readonly face: Face;
}

/** Describes where the eyes look, across and down from ahead. */
export interface Gaze {
  readonly x: readonly Key[];
  readonly y: readonly Key[];
}

/** Describes what the stage shows from a time: the look, and in a room its decor. */
export interface Shown {
  readonly atMs: number;
  readonly look: Look;
  readonly decor: Decor | undefined;
}

/** Describes a new dye or pattern soaking up the fur: the look it soaks up as, drawn over the one shown below a height its keys move. */
export interface Soak {
  readonly look: Look;
  readonly fromY: readonly Key[];
}

/** Describes a while in a moment, from a time until another, in milliseconds from the tap. */
export interface Span {
  readonly fromMs: number;
  readonly untilMs: number;
}

/** Describes a visit's card as a moment shows it: from when it starts to rise until it is up, at once where the two are one, when each star it shows lights, and when its gift shows on it. */
export interface CardShown extends Span {
  /** When each star earned lights, in their order, as its sound plays. */
  readonly litMs: readonly number[];
  /** When its gift shows, where it shows one: a new one after the loom's clack, one the player has already as the card starts to rise. */
  readonly giftMs: number | undefined;
}

/** Describes a point in a fuzzball's units. */
export type At = readonly [x: number, y: number];

/** Describes an effect a moment spawns, at its time. */
export type Effect =
  /** Tufts in the fur's colors, flung from a point and falling. */
  | {
      readonly kind: "fluff";
      readonly atMs: number;
      readonly at: At;
      readonly dyes: readonly DyeId[];
      readonly count: number;
      readonly lifeMs: number;
      /** How far they fly out over their life, in units, which each tuft scales by a factor of its own. */
      readonly speed: number;
      /** How far up they are flung as well. */
      readonly rise: number;
      /** The angles, in degrees clockwise from straight up, between which they fly. */
      readonly spread: readonly [number, number];
      /** The seed they are scattered from. */
      readonly seed: number;
    }
  /** A thin ring widening from a point. */
  | {
      readonly kind: "ring";
      readonly atMs: number;
      readonly at: At;
      readonly from: number;
      readonly to: number;
      readonly lifeMs: number;
    }
  /** 3 short jagged sparks where something touches the fur. */
  | { readonly kind: "crackle"; readonly atMs: number; readonly at: At }
  /** Small bolts about the fur, flickering. */
  | { readonly kind: "sparks"; readonly atMs: number; readonly untilMs: number }
  /** The stage whitening. */
  | { readonly kind: "flash"; readonly atMs: number; readonly lifeMs: number }
  /** What flies from a spot's thing as it answers a tap: stars that pop, drops that arc or steam that rises. */
  | {
      readonly kind: AnswerEffect;
      readonly atMs: number;
      readonly spot: SpotId;
      /** The middle of the thing's picture and half its width, in a room's units, about which it flies. */
      readonly view: View;
      /** When the thing stops answering, from the tap, where what still flies is cut, as the sketch draws it only while the thing answers. */
      readonly untilMs: number;
    }
  /** A spot's light switched on or off, with no fade. */
  | {
      readonly kind: "light";
      readonly atMs: number;
      readonly spot: SpotId;
      readonly on: boolean;
    };

/** Describes a sound started, or one held cut short, at a time. */
export type Cue =
  | { readonly kind: "play"; readonly atMs: number; readonly sound: SoundName }
  | { readonly kind: "stop"; readonly atMs: number; readonly sound: SoundName };

/** Describes a moment: everything a tap's change plays as, until it is over. */
export interface Moment {
  /** What the stage shows, each from its time, in order, the first from the tap. */
  readonly shows: readonly [Shown, ...Shown[]];
  readonly soak: Soak | undefined;
  readonly body: Track;
  readonly fur: Track;
  readonly worn: Readonly<Partial<Record<WornSlot, Track>>>;
  /** A track for each clinger the look shows, in the look's order. */
  readonly clingers: readonly Track[];
  readonly spots: Readonly<Partial<Record<SpotId, SpotTrack>>>;
  readonly flying: readonly Flying[];
  /** The faces the eyes take, in order, at rest until the first. */
  readonly faces: readonly FaceAt[];
  readonly gaze: Gaze;
  /** The keys of the fur's charge, which lies between 2 levels as it moves. */
  readonly charge: readonly Key[];
  /** The keys of how far the fur stands out, from 1, as it grows, to 0, pulled in to the body for a cut. */
  readonly trim: readonly Key[];
  /** While the fur under a hat stands up, unpressed, as a hat lands or arrives, or as anything lifts off, as the sketch's takeOff() has it, or none. */
  readonly unpressed: Span | undefined;
  readonly effects: readonly Effect[];
  readonly cues: readonly Cue[];
  /** A visit's card, where the moment shows one, as it arrives or is done. */
  readonly card: CardShown | undefined;
  /** When a fuzzball other than the one the stage showed before the moment stands on it, the one before gone, as a visitor arrives; or none, where the stage's fuzzball stays. */
  readonly arrivalMs: number | undefined;
  /** When everything has come to rest: never, for a moment that rests until the next takes its place, as a hold does. */
  readonly untilMs: number;
}

/** Describes every number of a part at a frame, a record the scene keeps and sampling writes into. */
export type PartFrame = Record<Channel, number>;

/** Describes a thing in the air at a frame, a record the scene keeps and sampling writes into. */
export interface FlyingFrame extends PartFrame {
  /** What it is, or none where no thing is in the air at the frame. */
  thing: Worn | undefined;
}

/**
 * Describes a moment at a frame: the records the scene keeps, each written
 * in place by sampling, so a frame makes no records.
 */
export interface MomentFrame {
  look: Look;
  decor: Decor | undefined;
  /** The look a new dye or pattern soaks up as, and the height below which it shows, or none. */
  soak: { look: Look; fromY: number } | undefined;
  readonly body: PartFrame;
  readonly fur: PartFrame;
  readonly worn: Readonly<Record<WornSlot, PartFrame>>;
  /** A record for each clinger a look can hold, as many as `CLING_SPOTS`, in the look's order. */
  readonly clingers: readonly PartFrame[];
  readonly spots: Readonly<Record<SpotId, PartFrame>>;
  /** A record for each thing that can be in the air at once. */
  readonly flying: readonly FlyingFrame[];
  face: Face;
  gazeX: number;
  gazeY: number;
  charge: number;
  trim: number;
  /** Whether the fur under a hat stands up, unpressed, at the frame. */
  unpressed: boolean;
  /** Whether the moment is over at the frame. */
  over: boolean;
}
