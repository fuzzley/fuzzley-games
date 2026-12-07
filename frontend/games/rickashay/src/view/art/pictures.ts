// The pictures the scene hands the shell, to show beside the canvas: each
// kind's whole brick, one frame of the atlas a kind, for the Ready card and
// the panels, and a floor bounce's spring, unlit and lit.

import {
  type BrickPictureEntry,
  brickPictureFrames,
} from "@fz/brick-wall/view/art";
import type { ArtFrame, ArtScale, Pictured } from "@fz/phaser/shapes";
import { KIND_IDS, type KindId } from "../../rules/catalog/kinds";
import { LEGEND, tintOf } from "../../rules/levels/legend";
import type { WallPalette } from "../colors/palette";
import { brickLayers, wallAtlasFrames } from "./atlas_frames";
import { FRAMES } from "./frames";

/**
 * Each kind's picture frame entry: its name and stacked layers from the
 * legend's first character for the kind in a wall's first cell, with the
 * tint it takes there (the first ink or a lock's 1 bolt), in the catalog's
 * order.
 */
const PICTURE_ENTRIES: readonly BrickPictureEntry[] = Object.entries(LEGEND)
  .filter(
    ([, { kind }], at, all) =>
      all.findIndex(([, brick]) => brick.kind === kind) === at,
  )
  .map(([character, brick]) => ({ ...brick, tint: tintOf(character, 0) }))
  .sort((a, b) => KIND_IDS.indexOf(a.kind) - KIND_IDS.indexOf(b.kind))
  .map(({ kind, tint, hits, plates }) => ({
    name: `picture-${kind}`,
    layers: brickLayers({ kind, tint, hits, full: hits, plates }),
  }));

/**
 * The frame each picture is, as `Pictures` takes them: each kind's, and a
 * floor bounce's spring, unlit and lit, the band's own frames, for This
 * shot beside the field.
 */
export const PICTURE_FRAMES: {
  readonly bricks: Partial<Readonly<Record<KindId, string>>>;
  readonly springs: { readonly off: string; readonly on: string };
} = {
  bricks: Object.fromEntries(KIND_IDS.map((kind) => [kind, `picture-${kind}`])),
  springs: { off: FRAMES.bounceOff, on: FRAMES.bounceOn },
};

/** Holds a picture of each frame {@link PICTURE_FRAMES} names, as a `data:` URL, in the same records. */
export type Pictures = Pictured<typeof PICTURE_FRAMES>;

/**
 * Returns the frames {@link PICTURE_FRAMES} names, drawn from the art's
 * frames at a scale: each kind's whole brick, its layers one over another
 * in a cell.
 *
 * It throws a `RangeError` for a layer the frames hold no frame of.
 */
export function pictureFrames(
  frames: readonly ArtFrame[],
  scale: ArtScale,
): readonly ArtFrame[] {
  return brickPictureFrames(PICTURE_ENTRIES, frames, scale);
}

/**
 * Returns every frame the scene's atlas bakes: the field's, as the art
 * draws them, then a picture of each kind of brick for the page.
 */
export function atlasWithPictures(
  palette: WallPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  const frames = wallAtlasFrames(palette, scale);
  return [...frames, ...pictureFrames(frames, scale)];
}
