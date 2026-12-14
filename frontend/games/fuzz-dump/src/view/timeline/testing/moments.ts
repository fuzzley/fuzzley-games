// The timeline's specs' helpers: the record of a drop on one of the
// design's boards, a record's timeline on a board 400 by 300, in a feel,
// and one fuzzball of it sampled at a time.

import { viewport } from "@fz/phaser/testing/pure";
import { assert } from "vitest";
import { beatsOf } from "../../../rules/beats/beats";
import type { RestRecord, ShakeRecord } from "../../../rules/game/records";
import { drop } from "../../../rules/game/rest";
import { type SceneName, gameOfScene } from "../../../testing/scenes";
import { layoutOf } from "../../board/layout";
import { timelineOf } from "../build";
import { type Feel, PINNED_FEEL } from "../feel";
import { type TrackSample, sampleAt } from "../sample";
import type { Timeline } from "../timeline";

/** The board the specs' timelines are laid out on: 400 by 300, a CSS pixel a device pixel. */
const LAYOUT = layoutOf(viewport(400, 300, 1));

/** Returns the record of the clump in play on one of the design's boards dropped, failing the spec where it has none. */
export function droppedOn(name: SceneName): RestRecord {
  const record = drop(gameOfScene(name));
  assert(record !== null, `No clump to drop on ${name}.`);
  return record;
}

/** Returns a record's timeline by its beats, on the specs' board, in a feel, the design's unless given. */
export function timelineFor(
  record: RestRecord | ShakeRecord,
  feel: Feel = PINNED_FEEL,
): Timeline {
  return timelineOf(record, beatsOf(record), LAYOUT, feel);
}

/** Returns a fuzzball of a timeline as it stands at a time, or undefined where the moment has done with it. */
export function fuzzballAt(
  timeline: Timeline,
  id: number,
  ms: number,
): TrackSample | undefined {
  return sampleAt(timeline, ms).tracks.get(id);
}
