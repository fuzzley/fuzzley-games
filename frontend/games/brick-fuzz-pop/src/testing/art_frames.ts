import { ART_ROLES, ART_SCALE } from "@fz/brick-wall/testing/art_frames";
import { keysOf } from "@fz/core/records";
import type { ArtFrame } from "@fz/phaser/shapes";
import { type BrickKindId, brickKind } from "../rules/catalog/bricks";
import { LEGEND, PORTAL_MARKS } from "../rules/levels/legend";
import type { BrickLook } from "../view/art/art";
import { atlasFrames } from "../view/art/atlas_frames";
import { INKS } from "../view/art/frames";
import { wallPalette } from "../view/colors/palette";

/** Brick Fuzz Pop's light palette built from the shared art spec roles. */
export const ART_PALETTE = wallPalette(ART_ROLES, "light");

/**
 * The atlas's frames in the specs' palette, at `@fz/brick-wall/testing/art_frames`'
 * `ART_SCALE`, among which a spec finds one by its name with
 * `@fz/phaser/testing/pure`'s `frameNamed()`.
 */
export const ART_FRAMES: readonly ArtFrame[] = atlasFrames(
  ART_PALETTE,
  ART_SCALE,
);

/**
 * Returns every look a brick of a kind can take: each tint, a portal's its
 * pair's place among the legend's marks; each plating the legend's
 * characters for it give it; each count of hits it can start with, from
 * the fewest a level gives it to the most; and each count of them left,
 * or none, for a kind that never breaks.
 */
export function looksOf(kind: BrickKindId): readonly BrickLook[] {
  const { hits, mostHits } = brickKind(kind);
  const tints: readonly number[] =
    kind === "portal" ? PORTAL_MARKS.map((_, pair) => pair) : INKS;
  const platings = new Set(
    keysOf(LEGEND)
      .filter((character) => LEGEND[character].kind === kind)
      .map((character) => LEGEND[character].plates),
  );
  const fewest = hits === "never" ? 0 : hits;
  const fulls = Array.from(
    { length: mostHits - fewest + 1 },
    (_, more) => fewest + more,
  );
  return tints.flatMap((tint) =>
    [...platings].flatMap((plates) =>
      fulls.flatMap((full) =>
        Array.from({ length: Math.max(1, full) }, (_, taken) => ({
          kind,
          tint,
          hits: full === 0 ? 0 : taken + 1,
          full,
          plates,
        })),
      ),
    ),
  );
}
