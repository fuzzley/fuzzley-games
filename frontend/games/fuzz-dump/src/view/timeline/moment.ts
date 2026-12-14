import { beatsOf } from "../../rules/beats/beats";
import type { PlayEvent } from "../../rules/play/events";
import type { BoardLayout } from "../board/layout";
import { timelineOf } from "./build";
import type { Feel } from "./feel";
import { type PlayMs, playMsAtStep } from "./play_ms";
import { AT_REST, type TimelineSample, sampleAt } from "./sample";
import type { Timeline } from "./timeline";

/** Describes a moment the board plays: a rest's or a shake's timeline, and when in play it began. */
export interface Moment {
  readonly timeline: Timeline;
  readonly startMs: PlayMs;
}

/**
 * Returns the moment an event plays as, from its step, placed on the board
 * as laid out, in the view's feel: a rest's or a shake's, and null for any
 * other event.
 */
export function momentOf(
  event: PlayEvent,
  layout: BoardLayout,
  feel: Feel,
): Moment | null {
  if (event.type !== "rested" && event.type !== "shook") return null;
  const { record } = event;
  return {
    timeline: timelineOf(record, beatsOf(record), layout, feel),
    startMs: playMsAtStep(event.at),
  };
}

/** Returns a moment as it stands at a time of play, or the board at rest where there is none. */
export function sampleOfMoment(
  moment: Moment | null,
  now: PlayMs,
): TimelineSample {
  if (moment === null) return AT_REST;
  return sampleAt(moment.timeline, now - moment.startMs);
}
