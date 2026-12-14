import { type PlayEvent, reckonedWith } from "../../rules/play/events";
import { type Tray, emptyTray } from "../../rules/tray/tray";
import type { BoardLayout } from "../board/layout";
import { endTimelineOf, timelineOf } from "./build";
import type { Feel } from "./feel";
import { type PlayMs, playMsAtStep } from "./play_ms";
import { AT_REST, type TimelineSample, sampleAt } from "./sample";
import type { Timeline } from "./timeline";

/** Describes a moment the board plays: a rest's, a shake's or the end's timeline, and when in play it began. */
export interface Moment {
  readonly timeline: Timeline;
  readonly startMs: PlayMs;
}

/** A tray with no fuzzball in it, for a moment handed none. */
const NO_TRAY: Tray = emptyTray();

/**
 * Returns the moment an event plays as, from its step, placed on the board
 * as laid out, in the view's feel: a rest's or a shake's; the end's alone
 * for a game's end no rest plays, as where the clump out of the pocket had
 * no room; and null for any other event, an end the game's last rest plays
 * among them. It is placed by
 * the timing the event carries, the one the rules reckoned its beats with,
 * so it ends as the pile comes to rest.
 *
 * The tray, as the moment finds it or as it leaves it, holds the still
 * fuzzballs that a shake stands on end and the end puts to sleep. With
 * none, only the fuzzballs the record names move.
 */
export function momentOf(
  event: PlayEvent,
  layout: BoardLayout,
  feel: Feel,
  tray: Tray = NO_TRAY,
): Moment | null {
  if (event.type === "over") {
    if (event.byRest) return null;
    return {
      timeline: endTimelineOf(reckonedWith(event), tray, layout, feel),
      startMs: playMsAtStep(event.at),
    };
  }
  if (event.type !== "rested" && event.type !== "shook") return null;
  return {
    timeline: timelineOf(event.record, reckonedWith(event), tray, layout, feel),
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
