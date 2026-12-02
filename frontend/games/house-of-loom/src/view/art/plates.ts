// A thing shown alone on its tile, a room thing or a thing worn, on a plate
// that is the palette's well, the tile it lies on, or, in a light palette
// behind a pale thing, a tone deeper, as decision 42 has it, so a white
// bathtub, shaggy rug, goal or cobweb, or a white daisy, shows on its
// tile. Its color is as the design's shelf and its sheets give it, and its
// box as the sheets draw it, square about the thing. The design's shelf
// draws a thing worn on no plate, which in a light palette left a white
// one unseen on its tile.

import type { Painting } from "@fz/phaser/shapes";
import { plateBehind } from "../colors/deepen";
import type { ArtPalette, DyeInks } from "./art_palette";
import { type ThingDrawing, type View, pictureOf } from "./drawing";
import { type Art, box } from "./kit";

/**
 * How far a plate reaches from its thing's middle each way, and how round
 * its corners are, each a share of half the thing's view: as the design's
 * sheets draw a room thing alone, 172 units across its half, on a plate
 * 200 units across its half with corners of 44.
 */
export const PLATE = { reach: 200 / 172, corner: 44 / 172 } as const;

/**
 * Returns the plate a thing of a color is shown on alone, in its
 * view's units: none where the palette's well, the tile it lies on, shows
 * it, and a box a tone deeper where it is too pale to.
 */
export function plateUnder(
  view: View,
  thing: number,
  palette: ArtPalette,
): Art {
  const plate = plateBehind(palette, thing);
  if (plate === palette.well) return [];
  const [x, y, half] = view;
  const reach = half * PLATE.reach;
  return box(
    x - reach,
    y - reach,
    reach * 2,
    reach * 2,
    half * PLATE.corner,
    plate,
  );
}

/** Returns a thing shown alone in a dye as its tile's picture: on its plate, whose box is the picture's, its part behind the fuzzball under the rest. */
export function platedPicture(
  drawing: ThingDrawing,
  dye: DyeInks,
  palette: ArtPalette,
): Painting {
  const [x, y, half] = drawing.view;
  return pictureOf(
    [x, y, half * PLATE.reach],
    [
      ...plateUnder(drawing.view, dye.main, palette),
      ...(drawing.behind?.(dye, palette) ?? []),
      ...drawing.draw(dye, palette),
    ],
  );
}
