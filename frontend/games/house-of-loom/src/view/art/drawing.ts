// How a thing of the wardrobe or the house is drawn: the box a tile shows
// it in, and its shapes in a dye on a palette, in its own units; and how a
// drawing is laid in its box as a picture, for a page to show. A thing
// whose drawing hasn't been made yet is drawn as a stand-in, a felt square
// stitched with a cross, so a stage or a tile shows something in its place.

import {
  type PaintCommand,
  type Painting,
  group,
  path,
} from "@fz/phaser/shapes";
import type { ArtPalette, DyeInks } from "./art_palette";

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

/** The drawings made by `standIn()`, which `isStandIn()` knows. */
const STAND_INS = new WeakSet<ThingDrawing>();

/** Returns a number rounded to a hundredth, as a path writes it. */
function hundredths(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Returns a stand-in for a thing whose drawing hasn't been made: a square
 * of felt in its dye, 8 tenths as wide as its view, stitched round and
 * across in the dye's shade.
 */
export function standIn(view: View): ThingDrawing {
  const [x, y, half] = view;
  const reach = half * 0.8;
  const cross = reach * 0.75;
  const at = (across: number, down: number): string =>
    `${hundredths(x + across)} ${hundredths(y + down)}`;
  const square = `M${at(-reach, -reach)}H${hundredths(x + reach)}V${hundredths(y + reach)}H${hundredths(x - reach)}Z`;
  const stitches = `M${at(-cross, -cross)}L${at(cross, cross)}M${at(cross, -cross)}L${at(-cross, cross)}`;
  const stitch = { width: reach / 20, dash: [reach / 7, reach / 10] };
  const drawing: ThingDrawing = {
    view,
    draw: (dye) => [
      path(square, {
        fill: { color: dye.main },
        stroke: { color: dye.dark, ...stitch },
      }),
      path(stitches, { stroke: { color: dye.dark, ...stitch } }),
    ],
  };
  STAND_INS.add(drawing);
  return drawing;
}

/** Returns whether a drawing is a stand-in, made by `standIn()`. */
export function isStandIn(drawing: ThingDrawing): boolean {
  return STAND_INS.has(drawing);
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
