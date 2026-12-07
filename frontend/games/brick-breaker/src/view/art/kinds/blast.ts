import { bombMark } from "@fz/phaser/bricks";
import {
  type Area,
  type ArtScale,
  type DrawCommand,
  circle,
} from "@fz/phaser/shapes";
import type { BricksPalette } from "../../colors/palette";
import {
  type BrickArt,
  type KitSquare,
  dotRadius,
  kitPoint,
  kitSquare,
  untintedArt,
} from "./kit";

/**
 * The square `bombMark()` draws a blast brick's bomb in, a little smaller
 * than the kit's so its spark stays inside the brick.
 *
 * Its body lies at (96, 52), 21 round, rather than the kit's (96, 50), 23
 * round.
 */
const BOMB_SQUARE: KitSquare = { x: 46.3, y: -8.7, side: 108 };

/** The dots toward the bricks a blast reaches, at each place across on each place down, and their radius. */
const BLAST_DOTS = {
  across: [22, 178],
  down: [22, 46, 70],
  radius: 4,
} as const;

/** Returns a blast brick's marks: a dot toward each brick around it that it reaches, and its bomb, lit. */
function blastMarks(
  cell: Area,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const radius = dotRadius(cell, scale, BLAST_DOTS.radius);
  return [
    ...BLAST_DOTS.across.flatMap((x) =>
      BLAST_DOTS.down.map((y) =>
        circle(kitPoint(cell, [x, y]), radius, { color: palette.mark }),
      ),
    ),
    ...bombMark(
      kitSquare(cell, BOMB_SQUARE),
      {
        cut: palette.mark,
        shine: palette.bricks.blast,
        spark: palette.kindInks.spark,
      },
      scale.pixelRatio,
    ),
  ];
}

/** How a blast brick is drawn: its slab with reach dots and a lit bomb. */
export const BLAST_ART: BrickArt = untintedArt("blast", blastMarks);
