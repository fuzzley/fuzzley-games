// Each clump's picture for the shell, its fuzzballs at rest in its shape
// before any turn, drawn from the same commands as the frames the scene
// bakes, in the palette in use, for Pocket and Waiting to show (C11).

import {
  type ArtScale,
  type Drawing,
  shifted,
  svgImageOf,
} from "@fz/phaser/shapes";
import { SHAPES, type ShapeId } from "../../rules/clumps/shapes";
import type { ArtPalette } from "../colors/art_palette";
import { bodyDrawing } from "./bodies";
import { eyesDrawing, eyesOffsetOf } from "./eyes";

/** The scale a clump's picture is drawn at: a square 100 of its units across, a CSS pixel each, which an image scales as it shows. */
const PICTURE_SCALE: ArtScale = { unit: 100, pixelRatio: 1 };

/** Describes how many squares a clump's picture is across and down. */
export interface ClumpSpan {
  readonly across: number;
  readonly down: number;
}

/** Returns the squares a shape fills across and down, before any turn, which its picture is as large as. */
export function clumpSpanOf(shape: ShapeId): ClumpSpan {
  const { cells } = SHAPES[shape];
  const xs = cells.map(({ x }) => x);
  const ys = cells.map(({ y }) => y);
  return {
    across: Math.max(...xs) - Math.min(...xs) + 1,
    down: Math.max(...ys) - Math.min(...ys) + 1,
  };
}

/**
 * Returns a clump's picture in a palette: each of its fuzzballs at rest,
 * its body and its eyes looking straight out, in a square of its own, the
 * picture as large as {@link clumpSpanOf} says.
 */
export function clumpPicture(shape: ShapeId, palette: ArtPalette): Drawing {
  const { kind, cells } = SHAPES[shape];
  const square = PICTURE_SCALE.unit;
  const left = Math.min(...cells.map(({ x }) => x));
  const top = Math.min(...cells.map(({ y }) => y));
  const { across, down } = clumpSpanOf(shape);
  const body = bodyDrawing(kind, "rest", palette, PICTURE_SCALE);
  const eyes = eyesDrawing("rest", PICTURE_SCALE);
  const eyesAt = eyesOffsetOf(kind, { x: 0, y: 0 }, "rest");
  return {
    width: across * square,
    height: down * square,
    commands: cells.flatMap(({ x, y }) => {
      const middle = {
        x: (x - left + 0.5) * square,
        y: (y - top + 0.5) * square,
      };
      const looking = {
        x: middle.x + eyesAt.x * square,
        y: middle.y + eyesAt.y * square,
      };
      return [
        ...body.map((command) => shifted(command, middle)),
        ...eyes.map((command) => shifted(command, looking)),
      ];
    }),
  };
}

/** Returns a clump's picture in a palette as an image's address, as an `<img>`'s `src` takes it. */
export function clumpImage(shape: ShapeId, palette: ArtPalette): string {
  return svgImageOf(clumpPicture(shape, palette));
}
