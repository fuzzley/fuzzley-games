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

/**
 * Returns whether a moment is over at a time of play, as it stands then:
 * past its end, with no effect of it still under way, and no fuzzball it
 * moves, as a landing that springs back past the end is, but those it
 * holds for good, as a game's end holds the pile asleep, which their moods
 * hold from then.
 */
export function isMomentOver(
  moment: Moment,
  sample: TimelineSample,
  now: PlayMs,
): boolean {
  return (
    now >= moment.startMs + moment.timeline.endMs &&
    sample.effects.length === 0 &&
    onlyHeld(sample, moment.timeline)
  );
}

/** Returns whether each fuzzball a moment's sample still moves is one its timeline holds for good, as true for none. */
function onlyHeld({ tracks }: TimelineSample, timeline: Timeline): boolean {
  for (const id of tracks.keys()) {
    if (timeline.tracks.get(id)?.doneMs !== null) return false;
  }
  return true;
}
