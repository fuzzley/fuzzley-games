import { easeOutCubic, lerp, shareDone } from "@fz/core/math";
import type { Tumbler } from "../../rules/hazards/tumblers";
import type { Moment } from "./moment";
import type { Pose } from "./pose";

/** Describes where a tumbler was last drawn as it fell, and when. */
export interface Fall {
  /** When it was drawn, in the play's milliseconds. */
  readonly at: number;
  /** Where its middle was across, in widths. */
  readonly x: number;
  /** How high its middle was, in widths. */
  readonly y: number;
}

/** Records a tumbler's fall as it is drawn, written over each time. */
interface Falling {
  /** The tumbler's id. */
  readonly id: number;
  at: number;
  x: number;
  y: number;
  /** How many steps it had left to fall. */
  stepsLeft: number;
  /** Where on the rug it came to lie, across, or null while it hasn't landed. */
  landedX: number | null;
}

/** The fall of one that has long lain in its place, or never fell. */
export const LONG_LANDED: Fall = fallingOf(0);

/**
 * Remembers where each tumbler was last drawn as it fell, for it to come over
 * from there to its place on the rug.
 *
 * The rules lay one down at once in the nearest place with room, which may be
 * widths away.
 */
export class Landings {
  /** The falls of late, in the order they began: those long over are forgotten as the next begins. */
  private falls: readonly Falling[] = [];

  /** Remembers where a tumbler is posed at a moment of its fall. */
  follow(
    { id, steps, fallSteps }: Readonly<Tumbler>,
    { x, y }: Readonly<Pose>,
    moment: Moment,
  ): void {
    const fall = this.fallOf(id) ?? this.start(id, moment);
    fall.at = moment.playMs;
    fall.x = x;
    fall.y = y;
    fall.stepsLeft = fallSteps - steps;
  }

  /** Takes in that a tumbler has landed, and where across it lies: the one, of those last drawn falling, that had the least left to fall. */
  land(x: number): void {
    let landed: Falling | null = null;
    for (const fall of this.falls) {
      if (fall.landedX !== null) continue;
      if (landed === null || isNearerLanding(fall, landed)) landed = fall;
    }
    if (landed !== null) landed.landedX = x;
  }

  /** Returns the fall of the last that came to lie at a place across the rug. */
  fallTo(x: number): Fall {
    let last: Fall = LONG_LANDED;
    for (const fall of this.falls) {
      if (fall.landedX === x && fall.at > last.at) last = fall;
    }
    return last;
  }

  /** Returns what is remembered of a tumbler's fall, or null for one not drawn yet. */
  private fallOf(id: number): Falling | null {
    for (const fall of this.falls) if (fall.id === id) return fall;
    return null;
  }

  /** Starts to remember a tumbler's fall, and forgets those that are in their places by now. */
  private start(id: number, moment: Moment): Falling {
    const started = fallingOf(id);
    const kept = this.falls.filter((fall) => isComingOver(fall, moment));
    this.falls = [...kept, started];
    return started;
  }
}

/** Returns whether one that has landed is still coming over to its place at a moment. */
export function isComingOver({ at }: Fall, { playMs, feel }: Moment): boolean {
  return playMs - at < feel.landingMs;
}

/** Moves one posed in its place on the rug back toward where it was last drawn as it fell, by as much as it has yet to come over. */
export function comeOver(
  pose: Pose,
  { at, x, y }: Fall,
  { playMs, feel }: Moment,
): void {
  const come = easeOutCubic(shareDone(at, playMs, feel.landingMs));
  pose.x = lerp(x, pose.x, come);
  pose.y = lerp(y, pose.y, come);
}

/** Returns a record of a tumbler's fall, not drawn yet. */
function fallingOf(id: number): Falling {
  return { id, at: -Infinity, x: 0, y: 0, stepsLeft: 0, landedX: null };
}

/** Returns whether a fall was drawn later than another, or as late with less of it left. */
function isNearerLanding(
  fall: Readonly<Falling>,
  other: Readonly<Falling>,
): boolean {
  return (
    fall.at > other.at ||
    (fall.at === other.at && fall.stepsLeft < other.stepsLeft)
  );
}
