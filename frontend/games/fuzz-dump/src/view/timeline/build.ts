// A rest's or a shake's timeline, built from its record, its beats and
// the tray before it plays.

import { beatsOf } from "../../rules/beats/beats";
import type { RestRecord, ShakeRecord } from "../../rules/game/records";
import type { Timing } from "../../rules/timing";
import type { Tray } from "../../rules/tray/tray";
import type { BoardLayout } from "../board/layout";
import { Draft } from "./draft";
import type { Feel } from "./feel";
import { playRest } from "./rest";
import { playShake } from "./shake";
import type { Timeline } from "./timeline";

/**
 * Returns the timeline a rest's or a shake's moment plays as, placed by its
 * beats and every other number of a timing, the one the rules reckoned its
 * beats with, on the board as laid out, in the view's feel. The tray, as
 * the moment found it or as it left it, places the still fuzzballs, which
 * the record doesn't name: those a shake stands on end and the end puts to
 * sleep.
 */
export function timelineOf(
  record: RestRecord | ShakeRecord,
  timing: Timing,
  tray: Tray,
  layout: BoardLayout,
  feel: Feel,
): Timeline {
  const draft = new Draft(feel, layout, timing);
  const beats = beatsOf(record, timing);
  if ("waves" in record) {
    playRest(draft, record, beats, tray);
  } else {
    playShake(draft, record, beats, tray);
  }
  return draft.finish();
}
