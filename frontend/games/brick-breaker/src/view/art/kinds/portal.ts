import { type PortalBadge, portalMark } from "@fz/phaser/bricks";
import type { Area, ArtScale, DrawCommand } from "@fz/phaser/shapes";
import { portalInks } from "../../colors/brick_colors";
import type { BricksPalette, PortalPairInks } from "../../colors/palette";
import {
  type BrickArt,
  type KitSquare,
  drawBrick,
  kitSquare,
  nameAt,
} from "./kit";

/**
 * The square `portalMark()` draws a portal in, about the brick's middle,
 * 1.11 of its height, so its ring is the kit's, 40 round and 11 wide.
 *
 * The rest is `portalMark()`'s, in that square: its badge's disc is 16
 * round, where the kit's is 14.5, its dot 9.3, where the kit's is 9, and
 * its diamond reaches 14.5, where the kit's reaches 11, and is hollow, so
 * it differs from the dot in shape at the least units.
 */
const PORTAL_SQUARE: KitSquare = { x: 44.4, y: -5.6, side: 111.2 };

/**
 * The badge each pair of portals wears on its ring, by its brick's `pair`:
 * the first's (`@`) a dot and the second's (`%`) a diamond, so a player who
 * can't tell the pairs' inks apart tells them apart by shape.
 */
const PORTAL_BADGES: readonly PortalBadge[] = ["dot", "diamond"];

/** A portal's frames, by its brick's `pair`. */
const PORTAL_FRAMES: readonly string[] = PORTAL_BADGES.map(
  (badge) => `portal-${badge}`,
);

/**
 * Returns a portal, round, on no slab, as `portalMark()` draws it: its
 * middle in the marks' color, its arms spiralling out of it and a ring round
 * it in its pair's inks, and on the ring a disc in the marks' color with its
 * pair's badge.
 */
function portalMarks(
  cell: Area,
  badge: PortalBadge,
  inks: PortalPairInks,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  return portalMark(
    kitSquare(cell, PORTAL_SQUARE),
    badge,
    {
      middle: palette.mark,
      ring: inks.ring,
      glyph: inks.glyph,
      disc: palette.mark,
    },
    scale.pixelRatio,
  );
}

/** How a portal is drawn: a round ring and arms with its pair's dot or diamond badge. */
export const PORTAL_ART: BrickArt = {
  frameOf: (brick) => nameAt(PORTAL_FRAMES, brick.pair),
  frames: (palette, scale) =>
    PORTAL_BADGES.map((badge, pair) =>
      drawBrick(nameAt(PORTAL_FRAMES, pair), scale, (cell) =>
        portalMarks(cell, badge, portalInks(palette, pair), palette, scale),
      ),
    ),
};
