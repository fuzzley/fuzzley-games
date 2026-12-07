// A dasher going off, with its rush: it splits into two streaks that run
// its line, one each way, as it stretches along the line, narrows and is
// gone, and the board shakes.

import { squareOf } from "../../../../rules/board/cells";
import type { Blast } from "../../../../rules/move/record";
import { blastShakePx } from "../../../effects/shakes";
import { RAISED } from "../../board/looks";
import { type Part, cue, moves, sets, spawns } from "../../part";
import type { Reach } from "../../phases/reach";
import type { WavePlay } from "../../phases/wave_play";

/** Returns the parts of a dasher going off, its streaks running across the board for one across and down it for one down. */
export function dasherOff(
  blast: Blast,
  reach: Reach,
  play: WavePlay,
): readonly Part[] {
  const { feel } = play;
  const across = blast.what === "dasher-across";
  const stretches: readonly Part[] =
    blast.piece === null
      ? []
      : [
          ...sets(blast.piece, reach.startMs, { raise: RAISED.goingOff }),
          ...moves(blast.piece, reach.startMs, feel.dasherGoneMs, "out", {
            scaleX: across ? feel.dasherStretchScale : feel.dasherNarrowScale,
            scaleY: across ? feel.dasherNarrowScale : feel.dasherStretchScale,
            fade: 1,
          }),
          {
            what: "leaves",
            piece: blast.piece,
            atMs: reach.startMs + feel.dasherGoneMs,
          },
        ];
  return [
    cue("dash", reach.startMs, feel.dashVolume),
    ...streaksOf(blast, across, 0, reach, play),
    spawns({
      what: "shake",
      atMs: reach.startMs,
      px: blastShakePx(blast.what, feel),
    }),
    ...stretches,
  ];
}

/**
 * Returns the parts of the two streaks a blast sends along a line, a row
 * or a column some squares off its own, one each way from beside its
 * square, running on past the board's edge.
 */
export function streaksOf(
  blast: Blast,
  across: boolean,
  off: number,
  reach: Reach,
  play: WavePlay,
): readonly Part[] {
  const { feel, grid } = play;
  const at = squareOf(blast.square, grid.width);
  const from = across ? { x: at.x, y: at.y + off } : { x: at.x + off, y: at.y };
  const squares = Math.max(grid.width, grid.height) + feel.streakRunOnSquares;
  return [1, -1].map((way) =>
    spawns({
      what: "streak",
      atMs: reach.startMs + feel.streaksAfterMs,
      ms: squares * feel.dasherSquareMs,
      from,
      to: across
        ? { x: from.x + way * squares, y: from.y }
        : { x: from.x, y: from.y + way * squares },
      ink: blast.kind ?? "white",
    }),
  );
}
