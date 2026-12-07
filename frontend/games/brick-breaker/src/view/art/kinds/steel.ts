import { rivets, sheen, showsDetail } from "@fz/phaser/bricks";
import {
  type Area,
  type ArtScale,
  type DrawCommand,
  crispOutline,
} from "@fz/phaser/shapes";
import { BRICK_WIDTH } from "../../../rules/tuning";
import type { BricksPalette } from "../../colors/palette";
import {
  type BrickArt,
  type KitSquare,
  kitLength,
  kitPoint,
  kitSquare,
  kitWidth,
  untintedArt,
} from "./kit";

/** A steel brick's bevelled frame: its edge, its corners' radius and its line's width. */
const STEEL_FRAME = {
  x: 14,
  y: 13,
  width: 172,
  height: 65,
  radius: 8,
  line: 3.6,
} as const;

/** A steel brick's rivets, one in each corner of its frame: across and down, as shares of the brick, and their radius. */
const STEEL_RIVETS = {
  across: [0.13, 0.87],
  down: [0.24, 0.67],
  radius: 4.4,
} as const;

/**
 * The square `sheen()` draws a steel brick's sheen in, chosen so its first
 * stroke runs as the kit's, from (84, 58) to (106, 36).
 *
 * Its second stroke lies 4.4 of the kit's units on along itself from the
 * kit's, under a CSS pixel at the sizes the game draws.
 */
const SHEEN_SQUARE: KitSquare = { x: 37.6, y: -11.7, side: 122.2 };

/** Returns a steel brick's marks: its bevelled frame, and, where it is drawn large enough, a rivet in each of the frame's corners and its sheen. */
function steelMarks(
  cell: Area,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const line = { color: palette.kindInks.steelLine };
  const frame = crispOutline(
    {
      ...kitPoint(cell, [STEEL_FRAME.x, STEEL_FRAME.y]),
      width: kitLength(cell, STEEL_FRAME.width),
      height: kitLength(cell, STEEL_FRAME.height),
    },
    kitLength(cell, STEEL_FRAME.radius),
    { ...line, width: kitWidth(scale, STEEL_FRAME.line) },
  );
  if (!showsDetail(scale, BRICK_WIDTH)) return [frame];
  return [
    frame,
    ...rivets(
      cell,
      STEEL_RIVETS.across,
      STEEL_RIVETS.down,
      kitLength(cell, STEEL_RIVETS.radius),
      line,
    ),
    ...sheen(
      kitSquare(cell, SHEEN_SQUARE),
      palette.bricks.steel,
      scale.pixelRatio,
    ),
  ];
}

/** How a steel brick is drawn: its slab with bevelled frame, rivets, and sheen. */
export const STEEL_ART: BrickArt = untintedArt("steel", steelMarks);
