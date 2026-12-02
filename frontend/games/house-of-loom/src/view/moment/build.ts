// How a moment is written: each number of each part a list of keys on
// `@fz/core/keyframes`, set in the order they start, each from wherever the
// key before left it, and the eyes, the effects and the sounds beside them,
// each at a time in milliseconds from the tap. A curve no single easing
// draws, such as a thing's arc as it flies or the eyes following it, is
// traced as straight keys half a frame apart.

import { byStart, valueAt } from "@fz/core/keyframes";
import { itemAt } from "@fz/core/records";
import type { Judged } from "@fz/dress-up/rules/wishes";
import { WORN_SLOTS, type WornSlot } from "../../rules/catalog/slots";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";
import type { Worn, Look } from "../../rules/look/look";
import type { Face } from "../art/faces";
import type { SoundName } from "../sounds/sounds";
import { eased } from "./easing";
import type { FeelTuning } from "./feel";
import {
  CHANNELS,
  type At,
  type CardShown,
  type Channel,
  type Cue,
  type Easing,
  type Effect,
  type FaceAt,
  type Flying,
  type Key,
  type Moment,
  type Pivot,
  type Shown,
  type Soak,
  type Span,
  type SpotTrack,
  type Track,
} from "./moment";

/** Describes what the stage shows: the look, and in a room its decor. */
export type Showing = Omit<Shown, "atMs">;

/** Describes the stage as a tap lands, which the moment it plays as starts from. */
export interface StageAtTap {
  /** What the stage showed as the tap landed. */
  readonly was: Showing;
  /** What it shows once the tap's change has landed. */
  readonly is: Showing;
  /** Where the tapped tile lies, in the fuzzball's units, which a thing put on flies from and one taken off flies home to, or none for a tap elsewhere. */
  readonly tile: At | undefined;
  /** The fur's charge as a hold left it, between levels, where the tap is a finger lifting from the fuzzball or the touch on it taken away, or none for any other tap. */
  readonly held: number | undefined;
  /** The wishes of the visit in play judged once the tap's change has landed, which the bells of the wishes it grants count up by, or none where no visit is in play. */
  readonly judged: Judged | undefined;
}

/** How far apart the keys of a traced curve are at the most, in milliseconds: half a frame at 60 a second, so a frame between two strays from the curve by a fraction of what the curve moves in a frame. */
export const TRACE_MS = 1000 / 120;

/** Writes the keys of one number of a part, in the order they start. */
export class KeysDraft {
  private readonly written: Key[] = [];

  /** Adds a key that moves the number from where it stands to another over a while, by an easing. */
  move(atMs: number, ms: number, to: number, easing: Easing): this {
    this.written.push({ atMs, ms, to, easing });
    return this;
  }

  /** Adds a key that puts the number at once where it stands from then. */
  jump(atMs: number, to: number): this {
    return this.move(atMs, 0, to, "linear");
  }

  /**
   * Adds keys that move the number along a curve from a time to another,
   * jumping to where the curve starts, then in straight lines no more than
   * {@link TRACE_MS} apart, each ending on the curve.
   */
  trace(fromMs: number, untilMs: number, at: (ms: number) => number): this {
    this.jump(fromMs, at(fromMs));
    const steps = Math.max(1, Math.ceil((untilMs - fromMs) / TRACE_MS));
    const step = (untilMs - fromMs) / steps;
    for (let index = 1; index <= steps; index++) {
      const endMs = index === steps ? untilMs : fromMs + step * index;
      this.move(endMs - step, step, at(endMs), "linear");
    }
    return this;
  }

  /**
   * Adds keys that sway the number from 0 one way and the other, a radian
   * of its swing each `radianMs`, as far as `reach` at first and dying away
   * to 0 by a time.
   */
  sway(untilMs: number, reach: number, radianMs: number): this {
    return this.trace(
      0,
      untilMs,
      (at) => reach * Math.sin(at / radianMs) * (1 - at / untilMs),
    );
  }

  /**
   * Adds keys that swing the number about a value, a whole swing over
   * `periodMs`, out the way `reach` says first, as far as `reach` gives at
   * the middle of each half swing, from a time to another, where it lands
   * on the value: a key that rises and falls back for each half, so a swing
   * whose reach holds is a sine.
   */
  swing(
    fromMs: number,
    untilMs: number,
    periodMs: number,
    about: number,
    reach: (ms: number) => number,
  ): this {
    const half = periodMs / 2;
    this.jump(fromMs, about);
    for (let atMs = fromMs, way = 1; atMs < untilMs; atMs += half, way = -way) {
      const ms = Math.min(half, untilMs - atMs);
      this.move(atMs, ms, about + way * reach(atMs + ms / 2), "bump");
    }
    return this;
  }

  /** Returns the keys written, in the order they start. */
  keys(): readonly Key[] {
    return byStart(this.written);
  }

  /** Returns whether no key has been written. */
  isEmpty(): boolean {
    return this.written.length === 0;
  }
}

/** Writes the keys of each number of a part, in the order they start. */
export class TrackDraft {
  private readonly channels: Partial<Record<Channel, KeysDraft>> = {};

  /** Returns the keys of one of the part's numbers, being written. */
  of(channel: Channel): KeysDraft {
    const keys = this.channels[channel] ?? new KeysDraft();
    this.channels[channel] = keys;
    return keys;
  }

  /** Returns the track written, each number with keys in the order they start, those with none left out. */
  track(): Track {
    const track: Partial<Record<Channel, readonly Key[]>> = {};
    for (const channel of CHANNELS) {
      const keys = this.channels[channel];
      if (keys !== undefined && !keys.isEmpty()) {
        track[channel] = keys.keys();
      }
    }
    return track;
  }
}

/**
 * Writes a moment: what the stage shows from each time, a track for each
 * part that moves, the eyes, the fur's charge, the effects and the sounds,
 * and finishes it, working out when it is over.
 */
export class MomentDraft {
  /** The fuzzball's body's track: how far it is moved, lifted, squashed and leans. */
  readonly body = new TrackDraft();
  /** The fur's track, its turn the way it sways. */
  readonly fur = new TrackDraft();
  /** The keys of how far across the eyes look. */
  readonly gazeX = new KeysDraft();
  /** The keys of how far down the eyes look. */
  readonly gazeY = new KeysDraft();
  /** The keys of the fur's charge, from the first look's. */
  readonly charge = new KeysDraft();
  /** The keys of how far the fur stands out, from 1. */
  readonly trim = new KeysDraft();
  private readonly shows: [Shown, ...Shown[]];
  private readonly wornTracks: Partial<Record<WornSlot, TrackDraft>> = {};
  private readonly clingerTracks: TrackDraft[] = [];
  private readonly spotTracks: Partial<
    Record<SpotId, { readonly about: Pivot; readonly track: TrackDraft }>
  > = {};
  private readonly flights: Flying[] = [];
  private readonly faces: FaceAt[] = [];
  private readonly effects: Effect[] = [];
  private readonly cues: Cue[] = [];
  private soaking: Soak | undefined = undefined;
  private unpressing: Span | undefined = undefined;
  private carding: CardShown | undefined = undefined;
  private arriving: number | undefined = undefined;
  private restMs = 0;

  /** Starts a moment that shows something from the tap. */
  constructor(
    first: Showing,
    private readonly feel: FeelTuning,
  ) {
    this.shows = [{ atMs: 0, ...first }];
  }

  /** Shows something from a time, after all the moment shows before it. */
  show(atMs: number, showing: Showing): this {
    this.shows.push({ atMs, ...showing });
    return this;
  }

  /** Returns the track of the thing worn in a slot, being written. */
  worn(slot: WornSlot): TrackDraft {
    const track = this.wornTracks[slot] ?? new TrackDraft();
    this.wornTracks[slot] = track;
    return track;
  }

  /** Returns the track of the clinger at a place in the look's order, being written. */
  clinger(index: number): TrackDraft {
    while (this.clingerTracks.length <= index) {
      this.clingerTracks.push(new TrackDraft());
    }
    return itemAt(this.clingerTracks, index);
  }

  /** Returns the track of a room spot's thing, being written, which it turns and scales about a point of, the point given last. */
  spot(spot: SpotId, about: Pivot): TrackDraft {
    const track = this.spotTracks[spot]?.track ?? new TrackDraft();
    this.spotTracks[spot] = { about, track };
    return track;
  }

  /** Soaks a look up the fur, below a height its keys move, from their first until the stage shows it. */
  soak(look: Look, fromY: readonly Key[]): this {
    this.soaking = { look, fromY };
    return this;
  }

  /** Stands the fur under a hat up, unpressed, from a time until another. */
  unpress(fromMs: number, untilMs: number): this {
    this.unpressing = { fromMs, untilMs };
    return this;
  }

  /** Shows a visit's card, its stars and its gift. */
  card(card: CardShown): this {
    this.carding = card;
    return this;
  }

  /** Has a fuzzball other than the one the stage showed before stand on it from a time, the one before gone. */
  arrives(atMs: number): this {
    this.arriving = atMs;
    return this;
  }

  /** Puts a thing in the air from a time until another, moved by a track about its place worn. */
  fly(thing: Worn, fromMs: number, untilMs: number, keys: Track): this {
    this.flights.push({ thing, fromMs, untilMs, keys });
    return this;
  }

  /** Gives the eyes a face from a time. */
  face(atMs: number, face: Face): this {
    this.faces.push({ atMs, face });
    return this;
  }

  /** Moves the eyes to look at a place, across and down from ahead, over a while. */
  gaze(atMs: number, ms: number, x: number, y: number, easing: Easing): this {
    this.gazeX.move(atMs, ms, x, easing);
    this.gazeY.move(atMs, ms, y, easing);
    return this;
  }

  /** Spawns an effect. */
  effect(effect: Effect): this {
    this.effects.push(effect);
    return this;
  }

  /** Starts a sound, or cuts one short. */
  cue(cue: Cue): this {
    this.cues.push(cue);
    return this;
  }

  /** Starts a sound at a time. */
  plays(atMs: number, sound: SoundName): this {
    return this.cue({ kind: "play", atMs, sound });
  }

  /** Cuts a sound held short at a time. */
  stops(atMs: number, sound: SoundName): this {
    return this.cue({ kind: "stop", atMs, sound });
  }

  /** Keeps the moment playing until at least a time, though nothing moves then, and the fur's charge where its keys leave it until then: given infinity, until the next moment takes its place. */
  restsAt(atMs: number): this {
    this.restMs = Math.max(this.restMs, atMs);
    return this;
  }

  /**
   * Returns the moment written: everything in the order it starts, the
   * fur's charge brought to the last look's at once where its keys leave
   * it elsewhere, once it is shown and the moment no longer rests, and
   * over once everything has come to rest.
   */
  finish(): Moment {
    const shows: [Shown, ...Shown[]] = [
      this.shows[0],
      ...byStart(this.shows.slice(1)),
    ];
    const first = shows[0].look.charge;
    const last = itemAt(shows, shows.length - 1);
    const keys = this.charge.keys();
    if (
      valueAt(first, keys, Number.POSITIVE_INFINITY, eased) !== last.look.charge
    ) {
      this.charge.jump(
        Math.max(last.atMs, endOf(keys), this.restMs),
        last.look.charge,
      );
    }
    const worn: Partial<Record<WornSlot, Track>> = {};
    for (const slot of WORN_SLOTS) {
      const track = this.wornTracks[slot];
      if (track !== undefined) {
        worn[slot] = track.track();
      }
    }
    const spots: Partial<Record<SpotId, SpotTrack>> = {};
    for (const spot of SPOT_IDS) {
      const drafted = this.spotTracks[spot];
      if (drafted !== undefined) {
        spots[spot] = { about: drafted.about, keys: drafted.track.track() };
      }
    }
    const moment: Moment = {
      shows,
      soak: this.soaking,
      body: this.body.track(),
      fur: this.fur.track(),
      worn,
      clingers: this.clingerTracks.map((track) => track.track()),
      spots,
      flying: this.flights,
      faces: byStart(this.faces),
      gaze: { x: this.gazeX.keys(), y: this.gazeY.keys() },
      charge: this.charge.keys(),
      trim: this.trim.keys(),
      unpressed: this.unpressing,
      effects: byStart(this.effects),
      cues: byStart(this.cues),
      card: this.carding,
      arrivalMs: this.arriving,
      untilMs: 0,
    };
    return { ...moment, untilMs: this.restingAt(moment) };
  }

  /** Returns when everything a moment moves, shows, spawns or cues has come to rest. */
  private restingAt(moment: Moment): number {
    const tracks = [
      moment.body,
      moment.fur,
      ...Object.values(moment.worn),
      ...moment.clingers,
      ...Object.values(moment.spots).map((spot) => spot.keys),
      ...moment.flying.map((flying) => flying.keys),
    ];
    return Math.max(
      this.restMs,
      ...moment.shows.map((shown) => shown.atMs),
      ...tracks.flatMap((track) => Object.values(track).map(endOf)),
      ...moment.flying.map((flying) => flying.untilMs),
      ...moment.faces.map((face) => face.atMs),
      endOf(moment.gaze.x),
      endOf(moment.gaze.y),
      endOf(moment.charge),
      endOf(moment.trim),
      endOf(moment.soak?.fromY ?? []),
      moment.unpressed?.untilMs ?? 0,
      moment.card?.untilMs ?? 0,
      ...(moment.card?.litMs ?? []),
      moment.card?.giftMs ?? 0,
      ...moment.effects.map((effect) => effectEnd(effect, this.feel)),
      ...moment.cues.map((cue) => cue.atMs),
    );
  }
}

/** Returns when the last of some keys ends, or 0 for none. */
export function endOf(keys: readonly Key[]): number {
  return keys.reduce((end, key) => Math.max(end, key.atMs + key.ms), 0);
}

/** Returns when an effect is over: a lamp switched at once, and what flies from a room thing as the thing stops answering, where it is cut. */
export function effectEnd(effect: Effect, feel: FeelTuning): number {
  switch (effect.kind) {
    case "fluff":
    case "ring":
    case "flash":
      return effect.atMs + effect.lifeMs;
    case "crackle":
      return effect.atMs + feel.crackleMs;
    case "sparks":
    case "stars":
    case "drops":
    case "steam":
      return effect.untilMs;
    case "light":
      return effect.atMs;
  }
}

/** Returns a moment in which nothing moves: the stage shows what a tap led to at once, sounding a sound where one is given. */
export function stillMoment(
  showing: Showing,
  feel: FeelTuning,
  sound?: SoundName,
): Moment {
  const draft = new MomentDraft(showing, feel);
  if (sound !== undefined) {
    draft.plays(0, sound);
  }
  return draft.finish();
}
