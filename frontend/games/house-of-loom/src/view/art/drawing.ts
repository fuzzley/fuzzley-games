// How a thing of the wardrobe or the house is drawn: the box a tile shows
// it in, and its shapes in a dye on a palette, in its own units; and how a
// drawing is laid in its box as a picture, for a page to show. A hat or a
// pair of glasses is grown about a point, its box with it, as the design
// grows them to read on the fuzzball.

import { type PaintCommand, type Painting, group } from "@fz/phaser/shapes";
import type { ArtPalette, DyeInks } from "./art_palette";
import * as kit from "./kit";

/** Describes the middle of a picture, across and down, and half its width, in its drawing's units, for a tile or a page that shows it alone. */
export type View = readonly [x: number, y: number, half: number];

/** Returns a thing's shapes in a dye, on a palette, in its units. */
export type Draw = (
  dye: DyeInks,
  palette: ArtPalette,
) => readonly PaintCommand[];

/**
 * Describes how a thing is drawn: the box a tile shows it in, its shapes
 * over the fuzzball or in its spot, and, where it has one, its part behind
 * the fuzzball, as a cape's or a seat's.
 */
export interface ThingDrawing {
  readonly view: View;
  readonly draw: Draw;
  readonly behind?: Draw;
}

/**
 * Returns a drawing grown some times its size about a point, its view with
 * it, as the design grows a hat or a pair of glasses so it reads on the
 * fuzzball.
 *
 * Unlike the design's, it grows whatever it is handed: whether a hat is
 * fitted to the head is the catalog's to say, and `HAT_ART` leaves those
 * hats ungrown.
 */
export function grown<D extends ThingDrawing>(
  drawing: D,
  by: number,
  cx: number,
  cy: number,
): Omit<D, "view" | "draw" | "behind"> & ThingDrawing {
  const about = `translate(${cx} ${cy}) scale(${by}) translate(${-cx} ${-cy})`;
  const [x, y, half] = drawing.view;
  const { draw, behind } = drawing;
  return {
    ...drawing,
    view: [cx + (x - cx) * by, cy + (y - cy) * by, half * by],
    draw: (dye, palette) => kit.group(about, draw(dye, palette)),
    ...(behind === undefined
      ? {}
      : {
          behind: (dye: DyeInks, palette: ArtPalette) =>
            kit.group(about, behind(dye, palette)),
        }),
  };
}

/** Returns a drawing in its units as a picture of the box a view gives, the view's middle at the picture's, for a page to show as `svgOf()` writes it. */
export function pictureOf(
  view: View,
  commands: readonly PaintCommand[],
): Painting {
  const [x, y, half] = view;
  return {
    width: half * 2,
    height: half * 2,
    commands: [
      group(commands, {
        transform: `translate(${String(half - x)} ${String(half - y)})`,
      }),
    ],
  };
}
