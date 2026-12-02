// What a visit's wishes lay over the moment a tap plays as: the fuzzball's
// body moved, its eyes, the effects it spawns and the sounds it cues, each
// at a time from the tap. The sketch's moment begun last takes the whole
// frame over from the one before; here only each number of the body a
// layer moves, and the eyes where it gives them a face, are the layer's
// from its first key on, moving on from wherever the moment beneath left
// them, and the rest of the moment beneath plays on.

import { byStart } from "@fz/core/keyframes";
import type { SoundName } from "../../sounds/sounds";
import type { Face } from "../../art/faces";
import { TrackDraft, effectEnd, endOf } from "../build";
import type { FeelTuning } from "../feel";
import {
  CHANNELS,
  type Channel,
  type Cue,
  type Effect,
  type FaceAt,
  type Key,
  type Moment,
  type Track,
} from "../moment";

/** Describes what plays over a moment: the keys of the fuzzball's body, the faces its eyes take, the effects it spawns and the sounds it cues, each in the order it starts. */
export interface Layer {
  readonly body: Track;
  readonly faces: readonly FaceAt[];
  readonly effects: readonly Effect[];
  readonly cues: readonly Cue[];
}

/** Writes a layer: the fuzzball's body's keys, its eyes' faces, its effects and its sounds. */
export class LayerDraft {
  /** The fuzzball's body's track. */
  readonly body = new TrackDraft();
  private readonly faces: FaceAt[] = [];
  private readonly effects: Effect[] = [];
  private readonly cues: Cue[] = [];

  /** Gives the eyes a face from a time. */
  face(atMs: number, face: Face): this {
    this.faces.push({ atMs, face });
    return this;
  }

  /** Spawns an effect. */
  effect(effect: Effect): this {
    this.effects.push(effect);
    return this;
  }

  /** Starts a sound at a time. */
  plays(atMs: number, sound: SoundName): this {
    this.cues.push({ kind: "play", atMs, sound });
    return this;
  }

  /** Returns the layer written, everything in the order it starts. */
  layer(): Layer {
    return {
      body: this.body.track(),
      faces: byStart(this.faces),
      effects: byStart(this.effects),
      cues: byStart(this.cues),
    };
  }
}

/**
 * Returns a moment with a layer laid over it: each number of the body the
 * layer moves taken over by its keys from its first, the eyes by its faces
 * from its first where it has any, its effects and sounds beside the
 * moment's, and over once both have come to rest.
 */
export function laidOver(
  moment: Moment,
  layer: Layer,
  feel: FeelTuning,
): Moment {
  const body: Partial<Record<Channel, readonly Key[]>> = { ...moment.body };
  for (const channel of CHANNELS) {
    const keys = layer.body[channel];
    const first = keys?.[0];
    if (keys !== undefined && first !== undefined) {
      body[channel] = [
        ...startedBefore(moment.body[channel] ?? [], first.atMs),
        ...keys,
      ];
    }
  }
  const face = layer.faces[0];
  return {
    ...moment,
    body,
    faces:
      face === undefined
        ? moment.faces
        : [...startedBefore(moment.faces, face.atMs), ...layer.faces],
    effects: byStart([...moment.effects, ...layer.effects]),
    cues: byStart([...moment.cues, ...layer.cues]),
    untilMs: Math.max(moment.untilMs, restingAt(layer, feel)),
  };
}

/** Returns the items of a list in the order they start that start before a time. */
export function startedBefore<T extends { readonly atMs: number }>(
  items: readonly T[],
  ms: number,
): readonly T[] {
  return items.filter((item) => item.atMs < ms);
}

/** Returns when everything a layer moves, shows, spawns or cues has come to rest. */
function restingAt(layer: Layer, feel: FeelTuning): number {
  return Math.max(
    0,
    ...Object.values(layer.body).map(endOf),
    ...layer.faces.map((face) => face.atMs),
    ...layer.effects.map((effect) => effectEnd(effect, feel)),
    ...layer.cues.map((cue) => cue.atMs),
  );
}
