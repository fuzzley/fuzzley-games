import { EventLog, type NumberedEvent } from "@fz/core/event_log";
import type { SleeperKind } from "../flocks/kinds";
import type { Place } from "./moving";

/** The kinds of thing that happen on the field. */
export const FIELD_EVENT_KINDS = [
  /** A wave's flock sets out from over the sky. Its `count` is the wave. */
  "wave",
  /** A sleeper wakes and floats off, out of the flock, the air or the rug. Its `count` is what it scored, and its `by` what woke it. */
  "wake",
  /** A spark reaches a sleeper of the flock that takes another to wake. */
  "stir",
  /** A yawn or a tumbler reaches you and makes you drowsy, and your static goes. Its `by` says which. */
  "drowsy",
  /** You are no longer drowsy, and nothing makes you so for a while. */
  "wide",
  /** Your static is full, so your jolt is ready. */
  "ready",
  /** You fire your jolt. Its `count` is how many of the flock its static will wake. */
  "jolt",
  /** Static sets out for a sleeper of the flock, from you or from the one that passes it on, which its `fromX` and `fromY` place: from you in the step the sleeper wakes in, just before it does, and from another the tuning's `joltStepMs` before it wakes. */
  "arc",
  /** You send up a spark. */
  "spark",
  /** A yawner's yawn sets out. */
  "yawn",
  /** A spark pops a yawn. */
  "pop",
  /** You start to push a napper. */
  "push",
  /** A sleeper of the flock starts to rock. */
  "rock",
  /** A sleeper rolls out of the flock. */
  "roll",
  /** A tumbler comes to rest on the rug and sleeps on. */
  "land",
  /** The flock comes near to landing, once for each flock. */
  "low",
  /** The flock and its tumblers are all gone. Its `count` is the wave. */
  "cleared",
  /** The flock lands, and the game ends. Its `count` is the game's score. */
  "over",
] as const;

/** Names a kind of thing that happens on the field. */
export type FieldEventKind = (typeof FIELD_EVENT_KINDS)[number];

/** Names the kinds of thing that have no place on the sky. */
type PlacelessKind = "wave" | "low" | "cleared" | "over";

/**
 * Names what wakes a sleeper: a spark; static, running through the flock;
 * the jolt itself, on the rug and among the tumblers; or a push.
 */
export type WokenBy = "spark" | "static" | "jolt" | "push";

/** Names what makes you drowsy. */
export type DrowsyBy = "yawn" | "tumbler";

/** Records something that happened on the field, for the scene to play and the shell to hear. */
export interface FieldEvent extends NumberedEvent {
  kind: FieldEventKind;
  /** Where it happened, in widths from the sky's left edge, or 0, as `y` is, for a wave's coming, its clearing, a flock's coming low and the end. */
  x: number;
  /** The height it happened at, in widths: a sleeper's middle, a popped yawn's, yours on the rug, or the rug's top for a spark or a jolt. */
  y: number;
  /** The kind of the sleeper it happened to, or null for an event of none. */
  sleeper: SleeperKind | null;
  /** What its kind counts, a whole number: points for a `wake` or an `over`, the wave for a `wave` or a `cleared`, sleepers for a `jolt`, and 0 for any other. */
  count: number;
  /** What brought on a `wake` or a `drowsy`, and null for any other, and for a napper that wakes as its flock is cleared or a tumbler that finds no room on the rug. */
  by: WokenBy | DrowsyBy | null;
  /** Where an `arc` sets out from, in widths from the sky's left edge, or 0 for any other. */
  fromX: number;
  /** The height an `arc` sets out from, the rug's top where that is you, or 0 for any other. */
  fromY: number;
}

/** How many events the log keeps, far more than a frame's steps make. */
export const EVENT_LOG_SIZE = 256;

/** A record of no event, but for its serial, which each event's record starts from, so nothing of an older event is left in it. */
const BLANK_EVENT: Readonly<Omit<FieldEvent, "serial">> = Object.freeze({
  kind: "wave",
  x: 0,
  y: 0,
  sleeper: null,
  count: 0,
  by: null,
  fromX: 0,
  fromY: 0,
});

/** Where an event of no place is said to be. */
const NOWHERE: Readonly<Place> = { x: 0, y: 0 };

/** Keeps the field's latest events, for the scene to play and the shell to hear. */
export class FieldEventLog extends EventLog<FieldEvent> {
  constructor() {
    super(EVENT_LOG_SIZE, () => ({ serial: 0, ...BLANK_EVENT }));
  }

  /** Records an event of no place: the wave for one that comes or is cleared, the game's score for its end, and 0 for a flock come low. */
  add(kind: PlacelessKind, count: number): void {
    this.record(kind, NOWHERE).count = count;
  }

  /** Records what happened to you, at your middle's place, or at the rug's top above it for a spark. */
  addYou(kind: "wide" | "ready" | "spark", at: Readonly<Place>): void {
    this.record(kind, at);
  }

  /** Records you turned drowsy, at your middle's place, and by what. */
  addDrowsy(at: Readonly<Place>, by: DrowsyBy): void {
    this.record("drowsy", at).by = by;
  }

  /** Records your jolt, at the rug's top above you, and how many of the flock its static will wake. */
  addJolt(at: Readonly<Place>, count: number): void {
    this.record("jolt", at).count = count;
  }

  /** Records static setting out for a sleeper of the flock, at its place, and from where: the rug's top above you, or the place of the one that passes it on. */
  addArc(
    at: Readonly<Place>,
    sleeper: SleeperKind,
    from: Readonly<Place>,
  ): void {
    const event = this.recordSleeper("arc", at, sleeper);
    event.fromX = from.x;
    event.fromY = from.y;
  }

  /** Records a yawn popped, at its place. */
  addPop(at: Readonly<Place>): void {
    this.record("pop", at);
  }

  /** Records a sleeper woken, at its place, the points it scored, and by what, or null where nothing woke it. */
  addWake(
    at: Readonly<Place>,
    sleeper: SleeperKind,
    points: number,
    by: WokenBy | null,
  ): void {
    const event = this.recordSleeper("wake", at, sleeper);
    event.count = points;
    event.by = by;
  }

  /** Records what else happened to a sleeper, at its place. */
  addSleeper(
    kind: "stir" | "yawn" | "push" | "rock" | "roll" | "land",
    at: Readonly<Place>,
    sleeper: SleeperKind,
  ): void {
    this.recordSleeper(kind, at, sleeper);
  }

  /** Returns the next record, its kind, place and sleeper filled in. */
  private recordSleeper(
    kind: FieldEventKind,
    at: Readonly<Place>,
    sleeper: SleeperKind,
  ): FieldEvent {
    const event = this.record(kind, at);
    event.sleeper = sleeper;
    return event;
  }

  /** Returns the next record, its kind and place filled in and nothing of an older event left in it. */
  private record(kind: FieldEventKind, at: Readonly<Place>): FieldEvent {
    const event = Object.assign(this.next(), BLANK_EVENT);
    event.kind = kind;
    event.x = at.x;
    event.y = at.y;
    return event;
  }
}
