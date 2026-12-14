// What a wave cut loose falling: each group drops straight down as one,
// slow then faster, stretching as it goes, and lands a little softer than
// a drop, with a thump for each group. A fuzzball that falls again in the
// wave, as a group it lands on is cut loose in turn, falls on without
// landing in between.

import { itemAt } from "@fz/core/records";
import type { FallBeats } from "../../rules/beats/beats";
import type { Fall } from "../../rules/tray/tray";
import { type Draft, type DraftTrack, middleOf } from "./draft";
import { land } from "./landing";

/** Plays a wave's falls into a draft, each by its beats. */
export function playFalls(
  draft: Draft,
  falls: readonly Fall[],
  beats: readonly FallBeats[],
): void {
  const { feel } = draft;
  const lastFallOf = new Map<number, number>();
  falls.forEach(({ cells }, index) => {
    for (const { cell } of cells) lastFallOf.set(cell.id, index);
  });
  falls.forEach(({ cells, by }, index) => {
    const fall = itemAt(beats, index);
    for (const placed of cells) {
      const track = draft.trackOf(placed);
      fallDown(draft, track, fall, by);
      if (lastFallOf.get(placed.cell.id) === index) {
        land(draft, track, fall.landMs, feel.fallWeight);
      }
    }
    draft.cue({ atMs: fall.landMs, sound: "land", gain: feel.landGain });
    draft.endAt(fall.landMs);
  });
}

/**
 * Moves a fuzzball down so many rows over a fall, slow then faster,
 * stretching it as it goes, and leaves it on the square it falls to.
 */
export function fallDown(
  draft: Draft,
  track: DraftTrack,
  { fromMs, landMs }: FallBeats,
  by: number,
): void {
  const to = { x: track.at.x, y: track.at.y + by };
  const ms = landMs - fromMs;
  draft.key(track, "y", {
    atMs: fromMs,
    ms,
    to: middleOf(to).y,
    easing: "in",
  });
  draft.key(track, "scaleY", {
    atMs: fromMs,
    ms,
    to: 1 + draft.feel.fallStretch,
    easing: "arch",
  });
  track.at = to;
}
