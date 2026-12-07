// Shared fuzzball art helpers for a wall game: grid scale, outline and spark
// styles, body frames (with optional static sparks), hot-shot frames under a
// crown of flame, eye frames, and eye placement in field coordinates.

import {
  type EyesStyle,
  FUZZBALL_GRID,
  FUZZBALL_LOOK,
  type Strand,
  combedStrands,
  eyesCommands,
  fuzzballWearing,
  wornFlames,
  wornSparks,
} from "@fz/phaser/fuzzball";
import {
  type ArtFrame,
  type ArtScale,
  type LineStyle,
  centered,
  widthOf,
} from "@fz/phaser/shapes";
import type { Place } from "./field_metrics";
import type { WallPalette } from "./palette";

/** How wide the fuzzball's grid is drawn, in field units (a fortieth of a cell per grid unit). */
export const FUZZBALL_SIDE = 0.8;

/** How wide every fuzzball's outline is, in field units. */
export const FUZZBALL_OUTLINE_WIDTH = 0.03;

/** How wide one unit of the fuzzball's grid is drawn, in field units. */
export const FUZZBALL_GRID_UNIT = FUZZBALL_SIDE / FUZZBALL_GRID;

/** How wide a spark line is, in field units: one unit of the fuzzball's grid. */
export const FUZZBALL_SPARK_WIDTH = FUZZBALL_GRID_UNIT;

/** How far eyes shift in field units along the fuzzball's heading, matching `FUZZBALL_LOOK`. */
export const FUZZBALL_EYE_LOOK = {
  across: FUZZBALL_LOOK.across * FUZZBALL_GRID_UNIT,
  up: FUZZBALL_LOOK.down * FUZZBALL_GRID_UNIT,
} as const;

/** Fur combed completely straight on end, cached for hot shots. */
const FUR_ON_END = combedStrands(1);

/** Describes how to draw one fuzzball body frame. */
export interface FuzzballBodyOptions {
  /** Body and fur color; defaults to `palette.fuzzball`. */
  readonly color?: number;
  /** Fur strands to draw (e.g. `FUZZBALL_STRANDS` or `combedStrands(...)`). */
  readonly fur: readonly Strand[];
  /** Whether to outline and draw sparks around the fur. */
  readonly sparking?: boolean;
}

/** Describes how to draw a fuzzball's eye frame. */
export interface FuzzballEyesOptions {
  /** Eye pose passed to `eyesCommands()`, such as `{ face: "sleepy" }`. */
  readonly pose?: Parameters<typeof eyesCommands>[2];
  /** Minimum line width in device pixels; defaults to `Math.ceil(scale.pixelRatio)`. */
  readonly leastLine?: number;
}

/** Describes a fuzzball's position and heading for placing its eyes in field units. */
export interface FuzzballEyeMotion {
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  /** When true, the eyes look downward (e.g. dropping home) regardless of velocity. */
  readonly down?: boolean;
}

/** Returns how many device pixels one unit of the fuzzball's grid is drawn at. */
export function fuzzballGrid(scale: ArtScale): number {
  return (scale.unit * FUZZBALL_SIDE) / FUZZBALL_GRID;
}

/** Returns the fuzzball's mark-colored outline style at `scale`. */
export function fuzzballOutline(
  palette: Pick<WallPalette, "mark">,
  scale: ArtScale,
): LineStyle {
  return { color: palette.mark, width: widthOf(FUZZBALL_OUTLINE_WIDTH, scale) };
}

/** Returns the fuzzball's spark line style at `scale`. */
export function fuzzballSpark(
  palette: Pick<WallPalette, "spark">,
  scale: ArtScale,
): LineStyle {
  return { color: palette.spark, width: widthOf(FUZZBALL_SPARK_WIDTH, scale) };
}

/**
 * Returns one centered fuzzball body frame outlined in the mark color, with
 * optional static sparks outlined as one with the body.
 */
export function fuzzballBodyFrame(
  name: string,
  palette: Pick<WallPalette, "fuzzball" | "mark" | "spark">,
  scale: ArtScale,
  { color = palette.fuzzball, fur, sparking = false }: FuzzballBodyOptions,
): ArtFrame {
  const by = fuzzballGrid(scale);
  const outline = fuzzballOutline(palette, scale);
  const worn = sparking
    ? wornSparks(by, fuzzballSpark(palette, scale), outline)
    : {};
  return centered(name, fuzzballWearing(by, { color, outline, fur }, worn));
}

/**
 * Returns the centered hot-shot fuzzball frame in `palette.hotShot` under a
 * crown of flame, outlined as one in the mark color.
 */
export function hotShotFrame(
  name: string,
  palette: Pick<WallPalette, "hotShot" | "mark" | "spark">,
  scale: ArtScale,
  fur: readonly Strand[] = FUR_ON_END,
): ArtFrame {
  const by = fuzzballGrid(scale);
  const outline = fuzzballOutline(palette, scale);
  return centered(
    name,
    fuzzballWearing(
      by,
      { color: palette.hotShot, outline, fur },
      wornFlames(by, palette.spark, outline),
    ),
  );
}

/**
 * Returns one centered fuzzball eye frame cut out in `palette.mark`, keeping
 * stroke lines (such as sleepy lids) at least `leastLine` device pixels wide.
 */
export function fuzzballEyesFrame(
  name: string,
  palette: Pick<WallPalette, "mark">,
  scale: ArtScale,
  options: FuzzballEyesOptions = {},
): ArtFrame {
  const style: EyesStyle = {
    color: palette.mark,
    leastLine: options.leastLine ?? Math.ceil(scale.pixelRatio),
  };
  return centered(name, eyesCommands(fuzzballGrid(scale), style, options.pose));
}

/**
 * Writes where a fuzzball's eyes are drawn, in field units, into `into` and
 * returns it: shifted down when `down` holds, up while waiting (`speed === 0`),
 * and otherwise along its flight heading by {@link FUZZBALL_EYE_LOOK}.
 */
export function fuzzballEyesAt(
  { x, y, dx, dy, down = false }: FuzzballEyeMotion,
  into: Place,
): Place {
  const speed = Math.hypot(dx, dy);
  if (down || speed === 0) {
    into.x = x;
    into.y = y + (down ? -FUZZBALL_EYE_LOOK.up : FUZZBALL_EYE_LOOK.up);
  } else {
    into.x = x + (dx / speed) * FUZZBALL_EYE_LOOK.across;
    into.y = y + (dy / speed) * FUZZBALL_EYE_LOOK.up;
  }
  return into;
}
