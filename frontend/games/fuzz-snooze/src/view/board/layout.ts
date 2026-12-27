// Where the sky lies on a canvas, and where the shell's parts lie around it:
// in one column with it where the room is upright, and on either side of it
// where the room is wide or a phone lies on its side.

import { clamp, lerp } from "@fz/core/math";
import {
  type CellFit,
  type CssRect,
  PANEL_GAP_CSS_PX,
  type PixelRect,
  type SidePanels,
  type Viewport,
  cssRectOf,
  framePixels,
  roomInside,
  sidePanels,
} from "@fz/phaser/layout";
import { SKY_HEIGHT, SKY_WIDTH } from "../../rules/field/sky";

/** How thick the edge around the sky is, in CSS pixels. */
const EDGE_CSS_PX = 2;

/** The most a width of the sky grows to, in CSS pixels, however large its room. */
const MOST_WIDTH_CSS_PX = 48;

/** Describes a size that gives way, in CSS pixels, from its most where the room spares it to its least where it doesn't. */
interface GivingSize {
  readonly least: number;
  readonly most: number;
}

/**
 * How tall each part of a column is around the sky, from the top: the
 * readouts, on one line at the least and each value under its name at the
 * most, the line under the sky, and the thumb's strip.
 */
const PART_CSS_PX = {
  readouts: { least: 18, most: 44 },
  line: { least: 16, most: 20 },
  strip: { least: 72, most: 108 },
} as const satisfies Readonly<Record<string, GivingSize>>;

/** How far each part of a column lies from the next, the sky's edge counted as the sky's. */
const PART_GAP_CSS_PX: GivingSize = { least: 2, most: 8 };

/** How many gaps a column has, one either side of the sky and one over the strip. */
const PART_GAPS = 3;

/** The least a side of the sky takes for its parts, in CSS pixels, a gap from the sky's edge: as wide as Jolt under a thumb. */
const LEAST_SIDE_CSS_PX = 112;

/** Says where the parts of the shell lie in one column with the sky, each as wide as the room, up to the widest sky. */
export interface StackedParts {
  readonly arrangement: "stacked";
  /** The readouts, over the sky. */
  readonly readouts: CssRect;
  /** The line of words under the sky. */
  readonly line: CssRect;
  /** The strip under that for a thumb to slide you by, with Jolt at its right. */
  readonly strip: CssRect;
}

/** Says where the parts of the shell lie on either side of the sky, each as tall as the sky with its edge. */
export interface BesideParts {
  readonly arrangement: "beside";
  /** The room at the left, for the readouts, the line of words and, where the player slides by them, the slide buttons. */
  readonly left: CssRect;
  /** The room at the right, for Jolt, and for the keys where it is as wide as a panel (`PANEL_WIDTH_CSS_PX`). */
  readonly right: CssRect;
}

/** Says where the parts of the shell lie around the sky, in CSS pixels from the canvas's top left. */
export type ShellParts = StackedParts | BesideParts;

/** Says where the sky lies on the canvas in CSS pixels, for the shell to lay its own parts by and to read a finger by. */
export type CssLayout = ShellParts & {
  /** The sky, without its edge, from the canvas's top left. */
  readonly sky: CssRect;
  /** How many CSS pixels 1 width is, the sky's own measure. */
  readonly oneWidth: number;
};

/** Says where the sky lies on the canvas, a width of it as the fit's `cell`, and where the shell's parts lie around it. */
export interface SkyLayout extends CellFit {
  readonly parts: ShellParts;
}

/** Holds the room a canvas has inside its chrome, and what turns CSS pixels into its own. */
interface Room extends PixelRect {
  readonly pixelRatio: number;
  /** How thick the sky's edge is, in device pixels. */
  readonly edge: number;
}

/**
 * Returns where the sky lies on a canvas, inside the chrome, and the shell's
 * parts around it: the largest sky that leaves the parts their least room,
 * each width of it a whole number of device pixels, up to 48 CSS pixels.
 *
 * The parts lie in one column with the sky or on either side of it,
 * whichever leaves the larger sky, and where both leave the same, by whether
 * the room is taller than it is wide. In a column, what the sky spares the
 * parts take, each growing from its least to its most together, so a short
 * window's thumb strip gives way before its sky does.
 *
 * On a canvas too small for it all, a width is still a device pixel, and the
 * parts run past the room.
 */
export function layoutOf(viewport: Viewport): SkyLayout {
  const { pixelRatio } = viewport;
  const room: Room = {
    ...roomInside(viewport),
    pixelRatio,
    edge: framePixels(EDGE_CSS_PX, pixelRatio),
  };
  const stacked = stackedCell(room);
  const beside = besideCell(room);
  const goBeside =
    beside === stacked ? room.width > room.height : beside > stacked;
  return goBeside ? layBeside(room, beside) : layStacked(room, stacked);
}

/** Returns where a layout puts the sky and the shell's parts, in CSS pixels. */
export function cssLayoutOf({ css, parts }: SkyLayout): CssLayout {
  return { ...parts, sky: css, oneWidth: css.width / SKY_WIDTH };
}

/** Returns where across the canvas a layout draws a place on the sky, in device pixels, from its `x` in widths. */
export function acrossOf({ x, cell }: CellFit, skyX: number): number {
  return x + skyX * cell;
}

/** Returns how far down the canvas a layout draws a height on the sky, in device pixels, from its `y` in widths, which is measured up. */
export function downOf({ y, cell }: CellFit, skyY: number): number {
  return y + (SKY_HEIGHT - skyY) * cell;
}

/** Returns the largest width of a sky in one column with its parts, each at its least, in device pixels. */
function stackedCell(room: Room): number {
  return cellIn(room, room.width, room.height - partsHeight(room, 0));
}

/** Returns the largest width of a sky with its least room on either side, in device pixels. */
function besideCell(room: Room): number {
  const side = pixelsOf(room, PANEL_GAP_CSS_PX + LEAST_SIDE_CSS_PX);
  return cellIn(room, room.width - 2 * side, room.height);
}

/** Returns the largest width of a sky that fits a size with its edge, in whole device pixels, one at the least. */
function cellIn(room: Room, width: number, height: number): number {
  const fits = Math.min(
    (width - 2 * room.edge) / SKY_WIDTH,
    (height - 2 * room.edge) / SKY_HEIGHT,
    pixelsOf(room, MOST_WIDTH_CSS_PX),
  );
  return Math.max(1, Math.floor(fits));
}

/** Lays the sky, a width of it so many device pixels, in one column with the shell's parts, the column centered in the room. */
function layStacked(room: Room, cell: number): SkyLayout {
  const framed = framedSize(room, cell);
  const least = partsHeight(room, 0);
  const most = partsHeight(room, 1);
  const spare = room.height - framed.height - least;
  const share = clamp(spare / (most - least), 0, 1);

  const width = Math.min(
    room.width,
    SKY_WIDTH * pixelsOf(room, MOST_WIDTH_CSS_PX) + 2 * room.edge,
  );
  const x = room.x + Math.floor((room.width - width) / 2);
  const gap = partPixels(room, PART_GAP_CSS_PX, share);
  const height = framed.height + partsHeight(room, share);
  let top = room.y + Math.floor((room.height - height) / 2);
  /** Returns a part's rectangle at the column's foot so far, and moves the foot on past it. */
  const next = (size: GivingSize): CssRect => {
    const tall = partPixels(room, size, share);
    const rect = { x, y: top, width, height: tall };
    top += tall + gap;
    return cssRectOf(rect, room.pixelRatio);
  };

  const readouts = next(PART_CSS_PX.readouts);
  const skyTop = top;
  top += framed.height + gap;
  const line = next(PART_CSS_PX.line);
  const strip = next(PART_CSS_PX.strip);
  return skyAt(room, cell, skyTop, {
    arrangement: "stacked",
    readouts,
    line,
    strip,
  });
}

/** Lays the sky, a width of it so many device pixels, in the middle of the room, with the shell's parts on either side of it. */
function layBeside(room: Room, cell: number): SkyLayout {
  const { width, height } = framedSize(room, cell);
  const framed = {
    x: room.x + Math.floor((room.width - width) / 2),
    y: room.y + Math.floor((room.height - height) / 2),
    width,
    height,
  };
  const { left, right } =
    sidePanels(room, framed, room.pixelRatio) ?? narrowSides(room, framed);
  return skyAt(room, cell, framed.y, { arrangement: "beside", left, right });
}

/** Returns the room on either side of the sky where it is narrower than `sidePanels()` shows a panel: all of it, a panel's gap from the sky. */
function narrowSides(room: Room, framed: PixelRect): SidePanels {
  const gap = pixelsOf(room, PANEL_GAP_CSS_PX);
  const { y, height } = framed;
  const rightAt = framed.x + framed.width + gap;
  return {
    left: cssRectOf(
      { x: room.x, y, width: framed.x - gap - room.x, height },
      room.pixelRatio,
    ),
    right: cssRectOf(
      { x: rightAt, y, width: room.x + room.width - rightAt, height },
      room.pixelRatio,
    ),
  };
}

/** Returns a layout of the sky in the middle of the room across, its edge's top at a height, with the shell's parts around it. */
function skyAt(
  room: Room,
  cell: number,
  top: number,
  parts: ShellParts,
): SkyLayout {
  const { width: framedWidth } = framedSize(room, cell);
  const sky = {
    x: room.x + Math.floor((room.width - framedWidth) / 2) + room.edge,
    y: top + room.edge,
    width: SKY_WIDTH * cell,
    height: SKY_HEIGHT * cell,
  };
  const css = cssRectOf(sky, room.pixelRatio);
  return { cell, ...sky, frame: room.edge, css, parts };
}

/** Returns how large a sky is with its edge, in device pixels, a width of it so many. */
function framedSize(
  { edge }: Room,
  cell: number,
): Pick<PixelRect, "width" | "height"> {
  return {
    width: SKY_WIDTH * cell + 2 * edge,
    height: SKY_HEIGHT * cell + 2 * edge,
  };
}

/** Returns how tall a column's parts and gaps are together, a share of the way from their least to their most. */
function partsHeight(room: Room, share: number): number {
  let height = PART_GAPS * partPixels(room, PART_GAP_CSS_PX, share);
  for (const size of Object.values(PART_CSS_PX)) {
    height += partPixels(room, size, share);
  }
  return height;
}

/**
 * Returns a part's size a share of the way from its least to its most, in
 * whole device pixels, always rounded down: so the parts' own rounding takes
 * nothing from the sky, and all of them together no more than that share of
 * what it spares.
 */
function partPixels(
  { pixelRatio }: Room,
  { least, most }: GivingSize,
  share: number,
): number {
  const leastPixels = Math.floor(least * pixelRatio);
  const mostPixels = Math.floor(most * pixelRatio);
  return Math.floor(lerp(leastPixels, mostPixels, share));
}

/** Returns a size of so many CSS pixels in device pixels, to the nearest whole one. */
function pixelsOf({ pixelRatio }: Room, cssPx: number): number {
  return Math.round(cssPx * pixelRatio);
}
