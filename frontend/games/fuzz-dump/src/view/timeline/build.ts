// A rest's or a shake's timeline, built from its record and its beats
// before it plays.

import type { Beats } from "../../rules/beats/beats";
import type { RestRecord, ShakeRecord } from "../../rules/game/records";
import type { BoardLayout } from "../board/layout";
import { Draft } from "./draft";
import type { Feel } from "./feel";
import { playRest } from "./rest";
import type { Timeline } from "./timeline";

/**
 * Returns the timeline a rest's or a shake's moment plays as, placed by its
 * beats on the board as laid out, in the view's feel.
 *
 * Stand-in (V2): a rest's landing and its waves' rows clearing; what they
 * cut loose, a shake and the end move nothing.
 */
export function timelineOf(
  record: RestRecord | ShakeRecord,
  beats: Beats,
  layout: BoardLayout,
  feel: Feel,
): Timeline {
  const draft = new Draft(feel, layout);
  if ("waves" in record) playRest(draft, record, beats);
  return draft.finish();
}
