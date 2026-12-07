// An event's parts played on a board, for a spec of the view to sample:
// how a move played by hand's first wave plays, its gust as a turn on a
// full board makes it, the timeline a draft makes of an event's parts, at
// rest once they stop holding the board, or of a blast's, and how a piece
// or a loose sprite of a timeline looks at a moment.

import { itemAt } from "@fz/core/records";
import type { Gust } from "../rules/move/record";
import type { GridShown } from "../view/run_state";
import type { BlastEvent } from "../view/timeline/phases/blasts";
import { afterSwap } from "../view/timeline/board/board_after";
import { Draft } from "../view/timeline/draft";
import { FEEL, type FeelTuning } from "../view/timeline/config/feel";
import { POOLS } from "../view/timeline/config/limits";
import type { Part } from "../view/timeline/part";
import { reachesOf } from "../view/timeline/phases/reach";
import { frameFor, samplePiece, sampleSprite } from "../view/timeline/sample";
import type { Sampled, Timeline } from "../view/timeline/timeline";
import type { WavePlay } from "../view/timeline/phases/wave_play";
import type { MoveFixture } from "./fixtures/move_fixtures/shared";
import { moveStartOf } from "./shown_board";

/** When a wave's bunches hop off, once they have huddled from its start, at 0, as `firstWaveOf()` plays it. */
export const HOPS_MS = FEEL.huddleMs;

/**
 * Returns how a move played by hand's first wave plays: from 0, its
 * bunches hopping off at `HOPS_MS`, on the board its swap leaves, the wind
 * blowing down, at the design's feel, in full motion.
 *
 * @throws {RangeError} for a move that plays no wave.
 */
export function firstWaveOf(fixture: MoveFixture): WavePlay {
  const wave = itemAt(fixture.record.waves, 0);
  const grid = afterSwap(moveStartOf(fixture).grid, fixture.record.swap);
  return {
    wave,
    grid,
    blows: "down",
    startMs: 0,
    hopsMs: HOPS_MS,
    quickening: 1,
    before: 0,
    feel: FEEL,
    motion: "full",
  };
}

/**
 * Returns a move played by hand's gust as a turn of the wind on a full
 * board makes it: its fall, wave 0, letting nothing fall, and no wave
 * after it.
 *
 * @throws {RangeError} for a move that turns no wind.
 */
export function stillGustOf({ record }: MoveFixture): Gust {
  if (record.gust === null) {
    throw new RangeError("The move turns no wind.");
  }
  const fall = itemAt(record.gust.waves, 0);
  return { turns: record.gust.turns, waves: [{ ...fall, falls: [] }] };
}

/** Returns the timeline of a blast of a move played by hand's first wave, by its place among the wave's, played by an event as its reach times it. */
export function blastTimeline(
  fixture: MoveFixture,
  event: BlastEvent,
  index = 0,
): Timeline {
  const play = firstWaveOf(fixture);
  const reach = itemAt(reachesOf(play.wave, play.hopsMs, FEEL), index);
  return timelineOfParts(
    play.grid,
    event(itemAt(play.wave.blasts, index), reach, play),
  );
}

/** Returns the timeline a board plays once an event's parts are added to it, at the design's feel, in full motion. */
export function timelineOfParts(
  grid: GridShown,
  parts: readonly Part[],
): Timeline {
  const draft = new Draft(grid, [], "full");
  return draft.finish(Math.max(0, draft.add(parts)), null, FEEL, POOLS);
}

/**
 * Returns how a piece of a timeline looks at a moment, sampled by the feel
 * it was built at, whether it shows then or not: for a piece gone, where
 * it came to.
 *
 * @throws {Error} for a piece the timeline has no track for.
 */
export function pieceAt(
  timeline: Timeline,
  piece: number,
  ms: number,
  feel: FeelTuning = FEEL,
): Sampled {
  const index = timeline.pieces.findIndex(({ id }) => id === piece);
  const track = timeline.pieces[index];
  const frame = frameFor(timeline);
  const into = frame.pieces[index];
  const held = frame.heldPieces[index];
  if (track === undefined || into === undefined || held === undefined) {
    throw new Error(`The timeline has no track for piece ${String(piece)}.`);
  }
  return samplePiece(track, feel, ms, into, held);
}

/**
 * Returns how a loose sprite of a timeline, the first unless another place
 * among them is given, looks at a moment, as `pieceAt()` does a piece.
 *
 * @throws {Error} for a place the timeline has no loose sprite at.
 */
export function spriteAt(
  timeline: Timeline,
  ms: number,
  index = 0,
  feel: FeelTuning = FEEL,
): Sampled {
  const track = timeline.sprites[index];
  const frame = frameFor(timeline);
  const into = frame.sprites[index];
  const held = frame.heldSprites[index];
  if (track === undefined || into === undefined || held === undefined) {
    throw new Error(`The timeline has no loose sprite at ${String(index)}.`);
  }
  return sampleSprite(track, feel, ms, into, held);
}
