import { clamp } from "@fz/core/math";
import {
  BRICK_SLAB,
  scallopedCap,
  showsDetail,
  sproutMark,
} from "@fz/phaser/bricks";
import {
  type Area,
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  arcPoints,
  ring,
  stroke,
} from "@fz/phaser/shapes";
import type { Brick } from "../../../rules/bricks/bricks";
import { brickKind } from "../../../rules/catalog/bricks";
import { stepsIn } from "../../../rules/stepper";
import { BRICK_WIDTH } from "../../../rules/tuning";
import type { BricksPalette } from "../../colors/palette";
import {
  type BrickArt,
  type KitSquare,
  drawBrick,
  kitLength,
  kitPoint,
  kitSquare,
  kitWidth,
  nameAt,
  untintedArt,
} from "./kit";

/** A regrowing brick's cap of moss: how far down its scallops' middles lie, how many there are, how round, and how far under each its shadow lies. */
const MOSS_CAP = { foot: 30, count: 9, radius: 12, drop: 4 } as const;

/** The square `sproutMark()` draws a regrowing brick's sprout in, its foot in the cap at the kit's (100, 34). */
const SPROUT_SQUARE: KitSquare = { x: 40, y: -2, side: 120 };

/**
 * The ring a broken regrowing brick fills as it grows back, after the kit's
 * `regrowing()`: its middle, its radius and its line's width.
 */
const REGROW_RING = { middle: [100, 50], radius: 30, width: 6 } as const;

/** The square `sproutMark()` draws the sprout in the ring in, its foot at the kit's (100, 66), 1.1 times a cap's. */
const REGROWING_SPROUT: KitSquare = { x: 34, y: 26.4, side: 132 };

/** How many steps of its own a regrowing brick's ring fills in as it grows back, each a frame. */
export const REGROW_RING_STEPS = 24;

/** Each frame a broken regrowing brick shows as it grows back, its ring empty, then filled a step more, then full. */
const REGROWING_FRAMES: readonly string[] = Array.from(
  { length: REGROW_RING_STEPS + 1 },
  (_, step) => `regrowing-${String(step)}`,
);

/** Returns a regrowing brick's marks over its earth: a cap of moss down to a scalloped foot, and a sprout cut out of it. */
function regrowMarks(
  cell: Area,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  return [
    ...scallopedCap(
      cell,
      BRICK_SLAB,
      cell.y + kitLength(cell, MOSS_CAP.foot),
      {
        count: MOSS_CAP.count,
        radius: kitLength(cell, MOSS_CAP.radius),
        drop: kitLength(cell, MOSS_CAP.drop),
      },
      { cap: palette.kindInks.moss, shadow: palette.kindInks.mossShadow },
    ),
    ...sproutMark(
      kitSquare(cell, SPROUT_SQUARE),
      palette.mark,
      scale.pixelRatio,
    ),
  ];
}

/**
 * Returns the place a regrowing brick has left, as it grows back, its ring
 * filled a share of the way round from its top, clockwise: the ring's track
 * and what of it is filled, and, where a brick shows its finest detail, a
 * sprout in the ring.
 */
function regrowing(
  cell: Area,
  share: number,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const middle = kitPoint(cell, REGROW_RING.middle);
  const radius = kitLength(cell, REGROW_RING.radius);
  const style = {
    color: palette.kindInks.regrowRing,
    width: kitWidth(scale, REGROW_RING.width),
  };
  const top = -Math.PI / 2;
  return [
    ring(middle, radius, { ...style, color: palette.kindInks.regrowTrack }),
    ...(share > 0
      ? stroke(arcPoints(middle, radius, top, top + 2 * Math.PI * share), style)
      : []),
    ...(showsDetail(scale, BRICK_WIDTH)
      ? sproutMark(
          kitSquare(cell, REGROWING_SPROUT),
          palette.kindInks.regrowRing,
          scale.pixelRatio,
        )
      : []),
  ];
}

/** Returns the frames a broken regrowing brick shows as it grows back, one for each step of its ring. */
function regrowingFrames(
  palette: BricksPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return REGROWING_FRAMES.map((name, step) =>
    drawBrick(name, scale, (cell) =>
      regrowing(cell, step / REGROW_RING_STEPS, palette, scale),
    ),
  );
}

/** How a regrowing brick is drawn whole; broken, it shows its ring as it grows back besides. */
const WHOLE_REGROW = untintedArt("regrow", regrowMarks);

/** How a regrowing brick is drawn: earth under a moss cap whole, and its regrowing ring frames broken. */
export const REGROW_ART: BrickArt = {
  ...WHOLE_REGROW,
  frames: (palette, scale) => [
    ...WHOLE_REGROW.frames(palette, scale),
    ...regrowingFrames(palette, scale),
  ],
};

/**
 * Returns how far a broken brick that regrows has come toward growing back
 * at a step of the field, from 0 as it breaks to 1 once it may, or null for
 * one that is whole or never regrows.
 */
export function regrowShare(
  brick: Pick<Brick, "kind" | "broken" | "regrowsAt">,
  steps: number,
): number | null {
  if (!brick.broken) return null;
  const trait = brickKind(brick.kind).traits.find(
    (each) => each.kind === "regrows",
  );
  if (trait?.kind !== "regrows") return null;
  const growing = stepsIn(trait.afterMs);
  return clamp(1 - (brick.regrowsAt - steps) / growing, 0, 1);
}

/** Returns the name of the frame a broken regrowing brick shows as it grows back, its ring filled a share of the way. */
export function regrowingFrame(share: number): string {
  return nameAt(
    REGROWING_FRAMES,
    Math.floor(clamp(share, 0, 1) * REGROW_RING_STEPS),
  );
}
