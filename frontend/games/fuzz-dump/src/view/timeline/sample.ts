import type { Shift } from "@fz/core/motion";
import type { FuzzballFace } from "@fz/style/fuzzball";
import type { Look, Timeline, TimelineEffect } from "./timeline";

/** Describes a fuzzball as a moment has it at one time: its look and its face. */
export interface TrackSample {
  readonly look: Look;
  readonly face: FuzzballFace;
}

/** Describes an effect under way at one time, and how long since it began. */
export interface LiveEffect {
  readonly effect: TimelineEffect;
  readonly sinceMs: number;
}

/** Describes a moment as it stands at one time. */
export interface TimelineSample {
  /** Each fuzzball the moment moves, by its id, as it stands; one the moment has done with is not among them. */
  readonly tracks: ReadonlyMap<number, TrackSample>;
  /** Each effect under way, in the order they began. */
  readonly effects: readonly LiveEffect[];
  /** How far the board is shaken from where it rests, in device pixels. */
  readonly shake: Readonly<Shift>;
}

/** A board with no moment under way: nothing moved, no effect, no shake. */
export const AT_REST: TimelineSample = {
  tracks: new Map(),
  effects: [],
  shake: { x: 0, y: 0 },
};

/**
 * Returns a moment as it stands some milliseconds from its start.
 *
 * Stand-in (V2): the board at rest, whatever the moment.
 */
export function sampleAt(_timeline: Timeline, _ms: number): TimelineSample {
  return AT_REST;
}
