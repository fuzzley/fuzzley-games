// What a timeline is built in: each fuzzball's track as the parts of the
// moment move it, the effects and the sound cues, each added at its time,
// and when the moment is over, then made the timeline.

import { type Square, squareOf } from "@fz/core/grid";
import { byStart } from "@fz/core/keyframes";
import type { FuzzballFace } from "@fz/style/fuzzball";
import type { KindId } from "../../rules/clumps/shapes";
import type { Timing } from "../../rules/timing";
import { COLUMNS, type Placed, type Tray } from "../../rules/tray/tray";
import type { BoardLayout } from "../board/layout";
import type { Feel } from "./feel";
import {
  CHANNELS,
  type Channel,
  type FaceKey,
  type Key,
  type Look,
  type Place,
  type SoundCue,
  type Timeline,
  type TimelineEffect,
  type Track,
} from "./timeline";

/** Describes a fuzzball's track as a draft builds it, and where it stands so far. */
export interface DraftTrack {
  readonly id: number;
  readonly kind: KindId;
  readonly look: Look;
  readonly keys: Partial<Record<Channel, Key[]>>;
  readonly faces: FaceKey[];
  /** When it is gone, or null while it stays. */
  untilMs: number | null;
  /** The square it stands on, or will once what moves it is over, as the parts played so far have it. */
  at: Square;
}

/** Returns the middle of a square, as a place on the board. */
export function middleOf({ x, y }: Square): Place {
  return { x: x + 0.5, y: y + 0.5 };
}

/**
 * Builds a timeline in a feel, on a board as laid out, by a timing: each
 * part of a moment adds what it plays, at its time, and `finish()` makes
 * the timeline.
 */
export class Draft {
  private readonly tracks = new Map<number, DraftTrack>();
  private readonly effects: TimelineEffect[] = [];
  private readonly cues: SoundCue[] = [];
  private endMs = 0;
  private holds = false;

  constructor(
    readonly feel: Feel,
    readonly layout: BoardLayout,
    /** The numbers the moment's beats were reckoned with, which its parts read as the rules did. */
    readonly timing: Timing,
  ) {}

  /** Returns a fuzzball's track, begun at rest where it stands as the moment first meets it. */
  trackOf({ at, cell }: Placed): DraftTrack {
    const known = this.tracks.get(cell.id);
    if (known !== undefined) return known;
    const { x, y } = middleOf(at);
    const track: DraftTrack = {
      id: cell.id,
      kind: cell.kind,
      look: { x, y, scaleX: 1, scaleY: 1, turn: 0, alpha: 1, lift: 0 },
      keys: {},
      faces: [],
      untilMs: null,
      at,
    };
    this.tracks.set(cell.id, track);
    return track;
  }

  /** Returns the track of each fuzzball the moment has met so far. */
  everyTrack(): readonly DraftTrack[] {
    return [...this.tracks.values()];
  }

  /** Returns the track of each fuzzball of a tray, begun where the tray has it unless a part began it already. */
  trackEach(tray: Tray): readonly DraftTrack[] {
    return tray.flatMap((cell, index) =>
      cell === null
        ? []
        : [this.trackOf({ at: squareOf(index, COLUMNS), cell })],
    );
  }

  /** Adds a key that moves a number of a fuzzball's look. */
  key(track: DraftTrack, channel: Channel, key: Key): void {
    const keys = track.keys[channel];
    if (keys === undefined) {
      track.keys[channel] = [key];
    } else {
      keys.push(key);
    }
  }

  /**
   * Has a fuzzball's eyes take a face from a time on, in place of any a
   * part played before had it take from then, as a key stops where the
   * next starts: one cleared as it blinks from landing hops off happy, not
   * back at rest.
   */
  face(track: DraftTrack, atMs: number, face: FuzzballFace): void {
    const before = track.faces.filter((key) => key.atMs < atMs);
    track.faces.splice(0, track.faces.length, ...before, { atMs, face });
  }

  /** Has a fuzzball go at a time, the moment not over until it has gone. */
  gone(track: DraftTrack, atMs: number): void {
    track.untilMs = atMs;
    this.endAt(atMs);
  }

  /**
   * Adds an effect; of a throw of tufts, only as many as may fly beside
   * those thrown within a tuft's longest flight of it, the feel's most at
   * once, so which tufts fly is settled as the moment is built, not as it
   * plays.
   */
  effect(effect: TimelineEffect): void {
    if (effect.what !== "tufts") {
      this.effects.push(effect);
      return;
    }
    const { tuftMostMs, mostTufts } = this.feel;
    let flying = 0;
    for (const other of this.effects) {
      if (
        other.what === "tufts" &&
        Math.abs(other.atMs - effect.atMs) < tuftMostMs
      ) {
        flying += other.count;
      }
    }
    const count = Math.max(0, Math.min(effect.count, mostTufts - flying));
    this.effects.push({ ...effect, count });
  }

  /**
   * Shakes the board from a time, as wide as so many CSS pixels as it
   * starts, held so for a while, then halving every `shakeHalfMs` until it
   * is too faint to see; not at all where it starts too faint, as with no
   * width.
   */
  shake(atMs: number, cssPx: number, holdMs: number): void {
    const { shakeHalfMs, shakeStopCssPx } = this.feel;
    if (cssPx <= shakeStopCssPx) return;
    this.effects.push({
      what: "shake",
      atMs,
      ms: holdMs + shakeHalfMs * Math.log2(cssPx / shakeStopCssPx),
      holdMs,
      px: (cssPx / 2) * this.layout.pixelRatio,
    });
  }

  /** Adds a sound cue. */
  cue(cue: SoundCue): void {
    this.cues.push(cue);
  }

  /** Keeps the moment from being over before a time, as when a fuzzball lands on its last square. */
  endAt(atMs: number): void {
    this.endMs = Math.max(this.endMs, atMs);
  }

  /** Has the moment hold each fuzzball it moves as it last left it, to its end and after, as the end holds each asleep. */
  holdAll(): void {
    this.holds = true;
  }

  /** Returns the timeline built, each list in the order it starts. */
  finish(): Timeline {
    const tracks = new Map<number, Track>();
    for (const track of this.tracks.values()) {
      tracks.set(track.id, this.trackDone(track));
    }
    return {
      tracks,
      effects: byStart(this.effects),
      cues: byStart(this.cues),
      endMs: this.endMs,
      feel: this.feel,
    };
  }

  /** Returns a track as the timeline keeps it, its keys in the order they start, as its faces already are. */
  private trackDone(track: DraftTrack): Track {
    const keys: Partial<Record<Channel, readonly Key[]>> = {};
    let lastMs = 0;
    for (const channel of CHANNELS) {
      const moves = track.keys[channel];
      if (moves === undefined) continue;
      keys[channel] = byStart(moves);
      for (const { atMs, ms } of moves) lastMs = Math.max(lastMs, atMs + ms);
    }
    for (const { atMs } of track.faces) lastMs = Math.max(lastMs, atMs);
    const { id, kind, look, untilMs } = track;
    return {
      id,
      kind,
      look,
      keys,
      faces: [...track.faces],
      untilMs,
      doneMs: untilMs ?? (this.holds ? null : lastMs),
    };
  }
}
