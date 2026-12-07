import { bumperMark } from "@fz/phaser/bricks";
import {
  type Area,
  type ArtScale,
  type DrawCommand,
  turned,
} from "@fz/phaser/shapes";
import type { BricksPalette } from "../../colors/palette";
import { type BrickArt, type KitSquare, kitSquare, oneLookArt } from "./kit";

/**
 * The square `bumperMark()` draws a bumper in, about the brick's middle,
 * 1.08 of its height, so its disc is the kit's, 40 round.
 *
 * The rest is `bumperMark()`'s, in that square: its ring and cap are 26 and
 * 11.3 round, where the kit's are 26 and 11.5; its disc's middle lies at
 * 48.4 down, where the kit's lies at 48.5, and its shadow 3.8 below it,
 * where the kit's lies 4.5; and its ticks run from 47 to 53.5 out, 5.4
 * wide, where the kit's run from 45 to 53, 6 wide.
 */
const BUMPER_SQUARE: KitSquare = { x: 46, y: -4, side: 108 };

/** The way a bumper's tick toward its bottom right kicks out, 35° below across, as the kit's do. */
const BUMPER_TICKS = turned({ x: 1, y: 0 }, 35);

/**
 * Returns a bumper, round, on no slab, as `bumperMark()` draws it: its
 * ticks kicking out and its disc in its own color, the disc on a shadow, a
 * ring cut out of it in the marks' color, and a cap lighter in its middle.
 */
function bumperMarks(
  cell: Area,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const { bumper } = palette.bricks;
  return bumperMark(
    kitSquare(cell, BUMPER_SQUARE),
    { ticks: bumper, disc: bumper, ring: palette.mark },
    scale.pixelRatio,
    BUMPER_TICKS,
  );
}

/** How a bumper is drawn: a round disc with a cut-out ring and four outward ticks. */
export const BUMPER_ART: BrickArt = oneLookArt("bumper", bumperMarks);
