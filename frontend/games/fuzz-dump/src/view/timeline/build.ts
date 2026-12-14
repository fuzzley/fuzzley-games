// A rest's or a shake's timeline, built from its record, its beats and
// the tray before it plays.

import type { Beats } from "../../rules/beats/beats";
import type { RestRecord, ShakeRecord } from "../../rules/game/records";
import type { Tray } from "../../rules/tray/tray";
import type { BoardLayout } from "../board/layout";
import { Draft } from "./draft";
import type { Feel } from "./feel";
import { playRest } from "./rest";
import { playShake } from "./shake";
import type { Timeline } from "./timeline";

/**
 * Returns the timeline a rest's or a shake's moment plays as, placed by its
 * beats on the board as laid out, in the view's feel. The tray may be as
 * the moment found it or as it left it: it places only the fuzzballs the
 * record doesn't, which stand still.
 *
 * Stand-in (V2): a rest's landing and its waves, and a shake; the end
 * moves nothing.
 */
export function timelineOf(
  record: RestRecord | ShakeRecord,
  beats: Beats,
  tray: Tray,
  layout: BoardLayout,
  feel: Feel,
): Timeline {
  const draft = new Draft(feel, layout);
  if ("waves" in record) {
    playRest(draft, record, beats);
  } else {
    playShake(draft, record, beats, tray);
  }
  return draft.finish();
}
