// Where a moment's timeline stands at a time from its start: each
// fuzzball it still moves, its look and its face, each effect under way
// and what it shows, and the board at rest or shaken. A frame is a time,
// so a moment samples alike on every run and at any frame rate.

import { valueAt } from "@fz/core/keyframes";
import type { Shift } from "@fz/core/motion";
import { itemAt } from "@fz/core/records";
import type { FuzzballFace } from "@fz/style/fuzzball";
import type { KindId } from "../../rules/clumps/shapes";
import { eased } from "./easing";
import type { Feel } from "./feel";
import {
  type EffectPart,
  type LiveEffect,
  lastingMsOf,
  partsOf,
  shiftOf,
} from "./parts";
import {
  CHANNELS,
  type Channel,
  type FaceKey,
  type Key,
  type Look,
  type Timeline,
  type Track,
} from "./timeline";

/** Describes a fuzzball as a moment has it at one time: its kind, its look and its face. */
export interface TrackSample {
  readonly kind: KindId;
  readonly look: Look;
  readonly face: FuzzballFace;
}

export type { EffectPart, LiveEffect } from "./parts";

/** Describes a moment as it stands at one time. */
export interface TimelineSample {
  /** Each fuzzball the moment moves, by its id, as it stands; one the moment has done with is not among them. */
  readonly tracks: ReadonlyMap<number, TrackSample>;
  /** Each effect under way, in the order they began. */
  readonly effects: readonly LiveEffect[];
  /** What the effects under way show, resolved to what the scene draws, in the order they began. */
  readonly parts: readonly EffectPart[];
  /** How far the board is shaken from where it rests, in device pixels. */
  readonly shake: Readonly<Shift>;
}

/** A board with no moment under way: nothing moved, no effect, no shake. */
export const AT_REST: TimelineSample = {
  tracks: new Map(),
  effects: [],
  parts: [],
  shake: { x: 0, y: 0 },
};

/** The face a fuzzball shows before a moment gives it one. */
const RESTING_FACE: FuzzballFace = "rest";

/** The keys of a number no key moves. */
const NO_KEYS: readonly Key[] = [];

/**
 * Returns a moment as it stands some milliseconds from its start, in the
 * feel its timeline was built in.
 */
export function sampleAt(timeline: Timeline, ms: number): TimelineSample {
  const { feel } = timeline;
  const tracks = new Map<number, TrackSample>();
  for (const track of timeline.tracks.values()) {
    if (track.doneMs === null || ms < track.doneMs) {
      tracks.set(track.id, trackAt(track, ms, feel));
    }
  }
  const effects: LiveEffect[] = [];
  for (const effect of timeline.effects) {
    const sinceMs = ms - effect.atMs;
    if (sinceMs >= 0 && sinceMs < lastingMsOf(effect, feel)) {
      effects.push({ effect, sinceMs });
    }
  }
  return {
    tracks,
    effects,
    parts: partsOf(effects, feel),
    shake: shiftOf(effects, feel, { x: 0, y: 0 }),
  };
}

/** Returns how a fuzzball stands at a time: each number of its look moved by its keys, and the last face it took by then. */
function trackAt(track: Track, ms: number, feel: Feel): TrackSample {
  const ease = (easing: Key["easing"], done: number): number =>
    eased(easing, done, feel);
  const look: Record<Channel, number> = { ...track.look };
  for (let index = 0; index < CHANNELS.length; index++) {
    const channel = itemAt(CHANNELS, index);
    look[channel] = valueAt(
      track.look[channel],
      track.keys[channel] ?? NO_KEYS,
      ms,
      ease,
    );
  }
  return {
    kind: track.kind,
    look,
    face: faceAt(track.faces, ms),
  };
}

/** Returns the last face of a list in the order they come that a fuzzball has taken by a time, or its resting face before the first. */
function faceAt(faces: readonly FaceKey[], ms: number): FuzzballFace {
  let face = RESTING_FACE;
  for (const key of faces) {
    if (key.atMs > ms) break;
    face = key.face;
  }
  return face;
}
