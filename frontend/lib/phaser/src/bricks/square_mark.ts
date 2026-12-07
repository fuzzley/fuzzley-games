// Shared color constants and square-mark layout helpers for brick artwork.

import { type Area, widthOf } from "../shapes";

export const WHITE = 0xffffff;
export const BLACK = 0x000000;

/** The cosine and the sine of an eighth of a turn. */
export const EIGHTH = Math.SQRT1_2;

/**
 * Returns a line's width, given as a share of a square, in whole device
 * pixels, a CSS pixel at least at a pixel ratio, as `widthOf()` gives one
 * in field units, so a mark's lines grow with its square.
 */
export function widthIn(
  square: Area,
  share: number,
  pixelRatio: number,
): number {
  return widthOf(share, { unit: square.width, pixelRatio });
}

/** Throws for an area that isn't square, which a mark that stands in a square would draw stretched. */
export function requireSquare(area: Area): void {
  if (area.width !== area.height) {
    throw new RangeError(
      `A mark stands in a square, not in ${String(area.width)} by ${String(area.height)}`,
    );
  }
}
