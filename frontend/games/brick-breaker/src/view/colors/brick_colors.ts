import type { Brick } from "../../rules/bricks/bricks";
import type { BrickKindId } from "../../rules/catalog/bricks";
import { type BricksPalette, type PortalPairInks, tintAt } from "./palette";

/** Describes what a brick's body color reads of it. */
export type BrickColorLook = Pick<Brick, "kind" | "tint" | "shown" | "pair">;

/** Returns a pair of portals' inks, which the palette holds for every pair a level can lay; it throws for any other. */
export function portalInks(
  palette: BricksPalette,
  pair: number,
): PortalPairInks {
  const inks = palette.portals[pair];
  if (inks === undefined) throw new Error(`No portal pair ${String(pair)}.`);
  return inks;
}

/** The color each kind of brick is drawn in, which its shards and the bench's preview take. */
const BRICK_COLOR = {
  plain: (brick, palette) => tintAt(palette.tints, brick.tint),
  tough: (brick, palette) => tintAt(palette.toughTints, brick.tint),
  steel: (_, palette) => palette.bricks.steel,
  blast: (_, palette) => palette.bricks.blast,
  gift: (_, palette) => palette.bricks.gift,
  ghost: (brick, palette) =>
    tintAt(
      brick.shown ? palette.ghostTints.shown : palette.ghostTints.hidden,
      brick.tint,
    ),
  regrow: (_, palette) => palette.bricks.regrow,
  cage: (_, palette) => palette.bricks.cage,
  plated: (brick, palette) => tintAt(palette.toughTints, brick.tint),
  key: (_, palette) => palette.bricks.key,
  gate: (_, palette) => palette.bricks.gate,
  bumper: (_, palette) => palette.bricks.bumper,
  portal: (brick, palette) => portalInks(palette, brick.pair).ring,
  slider: (brick, palette) => tintAt(palette.tints, brick.tint),
} as const satisfies Readonly<
  Record<BrickKindId, (brick: BrickColorLook, palette: BricksPalette) => number>
>;

/** Returns the color a brick is drawn in, which its shards and the bench's preview take. */
export function brickColor(
  brick: BrickColorLook,
  palette: BricksPalette,
): number {
  return BRICK_COLOR[brick.kind](brick, palette);
}
