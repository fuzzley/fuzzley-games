// A wave's rows clearing: static crosses each from beyond the left wall
// to beyond the right, each fuzzball frizzes up as it is reached and hops
// off, swelling, rising and fading, a top row's fuzzballs each with a
// note of their own; the board shakes for 3 rows or more, and the points
// show, with the wave's place in a chain from its second.

import { itemAt } from "@fz/core/records";
import type { WaveBeats } from "../../rules/beats/beats";
import type { Wave } from "../../rules/game/records";
import { PINNED_TIMING } from "../../rules/timing";
import { COLUMNS } from "../../rules/tray/tray";
import type { SoundName } from "../sounds/sounds";
import { type Draft, middleOf } from "./draft";

/** The sound of a wave's rows, for 1 row up to 4 or more. */
const ROW_SOUNDS = [
  "row-1",
  "row-2",
  "row-3",
  "row-4",
] as const satisfies readonly SoundName[];

/**
 * Plays a wave's rows clearing into a draft, by its beats: its rows, the
 * fuzzballs in them and the points it scored, a rest's wave or a shake's,
 * and its place in its chain, from 0.
 */
export function playClear(
  draft: Draft,
  { rows, cleared, score }: Pick<Wave, "rows" | "cleared" | "score">,
  wave: number,
  beats: WaveBeats,
): void {
  const { feel } = draft;
  const { sparkSquareMs, hopMs } = PINNED_TIMING;
  const { startMs, clearMs } = beats;
  for (const row of rows) {
    const { y } = middleOf({ x: 0, y: row });
    draft.effect({
      what: "bolt",
      atMs: startMs,
      ms: COLUMNS * sparkSquareMs,
      wave,
      row,
      from: { x: -feel.boltPast, y },
      to: { x: COLUMNS + feel.boltPast, y },
    });
  }
  const sizeAt = Math.min(rows.length, ROW_SOUNDS.length) - 1;
  draft.cue({ atMs: startMs, sound: "crackle" });
  draft.cue({
    atMs: clearMs,
    sound: itemAt(ROW_SOUNDS, sizeAt),
    rung: wave + 1,
  });
  draft.shake(clearMs, itemAt(feel.rowShakeCssPx, sizeAt), 0);
  const topRow = itemAt(rows, 0);
  const scoreY = middleOf({ x: 0, y: topRow }).y - feel.scoreAbove;
  draft.effect({
    what: "score",
    atMs: clearMs,
    ms: feel.scoreMs,
    at: { x: COLUMNS / 2, y: scoreY },
    points: score,
  });
  if (wave > 0) {
    draft.cue({ atMs: startMs, sound: "chain" });
    draft.effect({
      what: "chain",
      atMs: startMs,
      ms: clearMs + feel.scoreMs - startMs,
      at: { x: COLUMNS / 2, y: scoreY - feel.chainAbove },
      times: wave + 1,
    });
  }
  for (const placed of cleared) {
    const track = draft.trackOf(placed);
    const { at, cell } = placed;
    const reachedMs = startMs + at.x * sparkSquareMs;
    const hopsMs = clearMs + at.x * sparkSquareMs;
    draft.key(track, "lift", {
      atMs: reachedMs,
      ms: 0,
      to: 1,
      easing: "linear",
    });
    draft.face(track, reachedMs, "eep");
    draft.face(track, hopsMs, "happy");
    const middle = middleOf(at);
    draft.effect({
      what: "tufts",
      atMs: hopsMs,
      at: middle,
      kind: cell.kind,
      id: cell.id,
      count: feel.hopTufts,
    });
    if (at.y === topRow) {
      draft.cue({
        atMs: hopsMs,
        sound: "hop",
        rung: at.x + 1,
        gain: feel.hopGain + feel.hopGainPerColumn * at.x,
      });
    }
    for (const channel of ["scaleX", "scaleY"] as const) {
      draft.key(track, channel, {
        atMs: hopsMs,
        ms: hopMs,
        to: feel.hopSwell,
        easing: "out",
      });
    }
    draft.key(track, "y", {
      atMs: hopsMs,
      ms: hopMs,
      to: middle.y - feel.hopRise,
      easing: "out",
    });
    const fadeFrom = hopMs * feel.hopFadeFrom;
    draft.key(track, "alpha", {
      atMs: hopsMs + fadeFrom,
      ms: hopMs - fadeFrom,
      to: 0,
      easing: "linear",
    });
    draft.gone(track, hopsMs + hopMs);
  }
}
