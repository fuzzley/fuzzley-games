// The timeline a record's moment plays as, built from the record and its
// beats before it plays: a track for each fuzzball it moves, by its id, each
// number of its look keyed on `@fz/core/keyframes`, the faces it takes, the
// effects the moment spawns and the sounds it cues, each at its millisecond
// from the moment's start. The scene samples it at each frame's time, so a
// frame is a time, the same on every run. Places are in squares, from the
// board's top left corner, a square's middle half a square in.

import type { Key as CoreKey } from "@fz/core/keyframes";
import type { FuzzballFace } from "@fz/style/fuzzball";
import type { KindId } from "../../rules/clumps/shapes";
import type { SoundName } from "../sounds/sounds";
import type { Feel } from "./feel";

/**
 * Every easing a key moves by: a straight line; out, fast then slowing;
 * in, slow then faster; an arch, out to its number at its middle and back
 * where it started; and a spring, to its number, past it and back, as a
 * landing fuzzball springs.
 */
export const EASINGS = [
  "linear",
  "out",
  "in",
  "arch",
  "spring",
] as const satisfies readonly string[];

/** An easing a key moves by, such as "out". */
export type Easing = (typeof EASINGS)[number];

/**
 * Every number of a fuzzball's look a track moves: its middle across and
 * down, in squares; its scale across and down; its turn, in radians; how
 * opaque it is, from 0 to 1; and how far its fur stands on end, from 0 to 1.
 */
export const CHANNELS = [
  "x",
  "y",
  "scaleX",
  "scaleY",
  "turn",
  "alpha",
  "lift",
] as const satisfies readonly string[];

/** A number of a fuzzball's look, such as "scaleY". */
export type Channel = (typeof CHANNELS)[number];

/** Describes a number of a fuzzball's look moving, from wherever it stands as the key starts. */
export type Key = CoreKey<Easing>;

/** Describes every number of a fuzzball's look as it stands. */
export type Look = Readonly<Record<Channel, number>>;

/** Describes the keys of each number of a fuzzball's look a track moves, in the order they start. */
export type Keys = Readonly<Partial<Record<Channel, readonly Key[]>>>;

/** Describes a fuzzball's eyes taking a face at a moment. */
export interface FaceKey {
  readonly atMs: number;
  readonly face: FuzzballFace;
}

/** Describes how a fuzzball moves and looks through a moment. */
export interface Track {
  /** The fuzzball's id (C18). */
  readonly id: number;
  readonly kind: KindId;
  /** Its look as the moment starts, before its keys move it. */
  readonly look: Look;
  readonly keys: Keys;
  /** Each face it takes, in order. */
  readonly faces: readonly FaceKey[];
  /** When it is gone, as one of a cleared row is, or null for one still in the tray once the moment is over. */
  readonly untilMs: number | null;
  /**
   * When the moment is done with it, after which it is drawn as the tray
   * has it: once it is gone, or once its last key and face are over; or
   * null for one the moment holds to its end and after, as the end holds
   * each fuzzball asleep. For one that goes, it is its `untilMs`: sampling
   * reads this alone.
   */
  readonly doneMs: number | null;
}

/** Describes a place on the board, in squares from its top left corner. */
export interface Place {
  readonly x: number;
  readonly y: number;
}

/** Describes an effect a moment spawns, which plays out by itself from its moment. */
export type TimelineEffect =
  /** A bolt of static leaping from one place to another. */
  | {
      readonly what: "bolt";
      readonly atMs: number;
      readonly ms: number;
      /** The place in its chain of the wave whose row it runs along, from 0, which with its row picks its shape. */
      readonly wave: number;
      readonly row: number;
      readonly from: Place;
      readonly to: Place;
    }
  /** Sparks of static about a place. */
  | {
      readonly what: "sparks";
      readonly atMs: number;
      readonly ms: number;
      readonly at: Place;
    }
  /** Tufts of a kind's fur thrown from a place. */
  | {
      readonly what: "tufts";
      readonly atMs: number;
      readonly at: Place;
      readonly kind: KindId;
      /** The id of the fuzzball that throws them, from which each tuft's throw is its own, the same every time. */
      readonly id: number;
      readonly count: number;
    }
  /** The points a wave scored, shown at a place. */
  | {
      readonly what: "score";
      readonly atMs: number;
      readonly ms: number;
      readonly at: Place;
      readonly points: number;
    }
  /** A wave's place in a chain, shown at a place as "×2" from its second wave on. */
  | {
      readonly what: "chain";
      readonly atMs: number;
      readonly ms: number;
      readonly at: Place;
      /** The wave's place in its chain, from 2. */
      readonly times: number;
    }
  /**
   * The board shaking, as far as `px` device pixels each way as it starts,
   * held so for `holdMs`, then dying away until `ms`.
   */
  | {
      readonly what: "shake";
      readonly atMs: number;
      readonly ms: number;
      readonly holdMs: number;
      readonly px: number;
    };

/** Describes a sound a moment plays, at its millisecond. */
export interface SoundCue {
  readonly atMs: number;
  readonly sound: SoundName;
  /**
   * How far up its ladder it plays, from 1 at its own pitch, each rung a
   * step higher. At its own pitch where left out.
   */
  readonly rung?: number;
  /** How loud it plays, from 0 to 1. At its full loudness where left out. */
  readonly gain?: number;
}

/** Describes how a record's moment plays, from its start. */
export interface Timeline {
  /** The track of each fuzzball the moment moves, by its id. */
  readonly tracks: ReadonlyMap<number, Track>;
  readonly effects: readonly TimelineEffect[];
  readonly cues: readonly SoundCue[];
  /**
   * When the moment is over: every fuzzball it moves on its last square or
   * gone, or at the end of a game, once the pile has nodded off and the
   * end's tail is over. A track may play on past it to its `doneMs`, as a
   * landing springs back, and an effect to its own end.
   */
  readonly endMs: number;
  /** The feel it was built in, which sampling reads too. */
  readonly feel: Feel;
}
