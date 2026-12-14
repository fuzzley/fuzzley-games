// The timeline's specs' helpers: the record of a drop or a shake on one
// of the design's boards and the tray it left, a record's timeline on a
// board 400 by 300, in a feel and by a timing, and one fuzzball of it
// sampled at a time.

import { viewport } from "@fz/phaser/testing/pure";
import { assert } from "vitest";
import type { RestRecord, ShakeRecord } from "../../../rules/game/records";
import type { Game } from "../../../rules/game/game";
import { drop } from "../../../rules/game/rest";
import { PINNED_TIMING, type Timing } from "../../../rules/timing";
import { type Tray, emptyTray } from "../../../rules/tray/tray";
import { type SceneName, gameOfScene } from "../../../testing/scenes";
import { layoutOf } from "../../board/layout";
import { timelineOf } from "../build";
import { type Feel, PINNED_FEEL } from "../feel";
import { type TrackSample, sampleAt } from "../sample";
import type { Timeline } from "../timeline";

/** The board the specs' timelines are laid out on: 400 by 300, a CSS pixel a device pixel. */
const LAYOUT = layoutOf(viewport(400, 300, 1));

/** Describes what a press did on one of the design's boards: its record, and the tray as it left it. */
export interface Pressed<R> {
  readonly record: R;
  readonly tray: Tray;
}

/** Returns what a press did on one of the design's boards, failing the spec where it did nothing. */
export function pressedOn<R>(
  name: SceneName,
  press: (game: Game) => R | null,
): Pressed<R> {
  const game = gameOfScene(name);
  const record = press(game);
  assert(record !== null, `Nothing to press on ${name}.`);
  return { record, tray: game.tray };
}

/** Returns the record of the clump in play on one of the design's boards dropped. */
export function droppedOn(name: SceneName): RestRecord {
  return pressedOn(name, drop).record;
}

/**
 * Returns a record's timeline on the specs' board, in a feel, the design's
 * unless given, with a tray, an empty one unless given, by a timing, the
 * pinned one unless given.
 */
export function timelineFor(
  record: RestRecord | ShakeRecord,
  feel: Feel = PINNED_FEEL,
  tray: Tray = emptyTray(),
  timing: Timing = PINNED_TIMING,
): Timeline {
  return timelineOf(record, timing, tray, LAYOUT, feel);
}

/** Returns a fuzzball of a timeline as it stands at a time, or undefined where the moment has done with it. */
export function fuzzballAt(
  timeline: Timeline,
  id: number,
  ms: number,
): TrackSample | undefined {
  return sampleAt(timeline, ms).tracks.get(id);
}
