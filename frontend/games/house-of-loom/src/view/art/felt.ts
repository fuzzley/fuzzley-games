// The felt patch's shapes, as the design's sketch/room/trim.mjs draws a
// panel at Some: the row of scallops its trim hangs in under it, the soft
// hills of the wave along the foot of its background, and the crosses of
// the weave the page is printed with. The shell writes
// each with svgOf() as a CSS mask, which it colors with the thread, so each
// is exact at a patch's size and needs no image file. A mask reads only how
// opaque a drawing is, so each is drawn in one opaque color.

import { type Painting, group, path } from "@fz/phaser/shapes";

/** How far a patch's trim hangs below it. */
export const DROP = 4.5;

/** How far a trim's top runs up under its patch, so no seam shows between the two. */
export const TUCK = 1.5;

/** How wide a scallop of a trim is, about: a row takes the whole number of them nearest its length. */
const SCALLOP = 15;

/** How far in from each side of a patch its trim starts, as a share of the radius its corners are rounded to. */
const TRIM_CORNER = 0.55;

/** How wide a hill of the wave is, about. */
const HILL = 96;

/** How high a hill of the wave rises. */
const RISE = 30;

/** How far past each side of a patch the wave's hills run. */
const SPILL = 14;

/** How far below a patch's foot the wave's hills stand. */
const SINK = 2;

/** How far apart the weave's crosses repeat, across and down. */
export const WEAVE = 30;

/** How far each arm of a cross of the weave reaches from its middle, across and down. */
const ARM = 2;

/** How wide the weave's threads are. */
const WEAVE_THREAD = 1.2;

/** The color each shape is filled in, as a mask reads it: opaque. */
const MASK = 0x000000;

/** Returns a number rounded to a hundredth, as a path writes it. */
function hundredths(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Returns the outline of a row of half ovals along a line, from a point,
 * each hanging below the line by a drop, or rising above it where the drop
 * is less than nothing, and each about a width wide: the row takes the
 * whole number of them nearest its length, one at least.
 */
function scallops(
  x: number,
  y: number,
  length: number,
  drop: number,
  about: number,
): string {
  const count = Math.max(1, Math.round(length / about));
  const wide = length / count;
  const arc = `A${String(hundredths(wide / 2))} ${String(hundredths(Math.abs(drop)))} 0 0 ${drop > 0 ? "0" : "1"}`;
  const line = String(hundredths(y));
  let outline = `M${String(hundredths(x))} ${line}`;
  for (let place = 1; place <= count; place++) {
    outline += `${arc} ${String(hundredths(x + wide * place))} ${line}`;
  }
  return `${outline}Z`;
}

/** Returns the outline of a box at the origin with its corners rounded to a radius, no more than half its shorter side, as CSS rounds a box's corners and `roundRect()` does. */
function roundedBox(width: number, height: number, corner: number): string {
  const r = hundredths(Math.min(corner, width / 2, height / 2));
  const arc = `A${String(r)} ${String(r)} 0 0 1`;
  const [wide, tall, right, bottom] = [
    width,
    height,
    width - r,
    height - r,
  ].map((value) => String(hundredths(value)));
  return (
    `M${String(r)} 0H${right}${arc} ${wide} ${String(r)}` +
    `V${bottom}${arc} ${right} ${tall}` +
    `H${String(r)}${arc} 0 ${bottom}V${String(r)}${arc} ${String(r)} 0Z`
  );
}

/**
 * Returns the trim that hangs under a patch of a width whose corners are
 * rounded to a radius: a row of scallops from a little in from each side,
 * in a drawing as wide as the patch and {@link TUCK} and {@link DROP} tall,
 * which lies behind the patch with its top {@link TUCK} above its foot.
 */
export function trimShape(width: number, corner: number): Painting {
  const inset = corner * TRIM_CORNER;
  const height = TUCK + DROP;
  const row = scallops(
    inset,
    0,
    Math.max(0, width - inset * 2),
    height,
    SCALLOP,
  );
  return { width, height, commands: [path(row, { fill: { color: MASK } })] };
}

/**
 * Returns the wave along the foot of a patch of a width and a height whose
 * corners are rounded to a radius: soft hills standing just below its foot,
 * clipped to the patch, in a drawing the patch's size, which lies over its
 * background.
 */
export function waveShape(
  width: number,
  height: number,
  corner: number,
): Painting {
  const hills = scallops(-SPILL, height + SINK, width + SPILL * 2, -RISE, HILL);
  return {
    width,
    height,
    commands: [
      group([path(hills, { fill: { color: MASK } })], {
        clip: { d: roundedBox(width, height, corner) },
      }),
    ],
  };
}

/**
 * Returns the faint weave the page is printed with, as a tile that repeats:
 * 2 small crosses in a square {@link WEAVE} a side, drawn as the design's
 * cloth() draws them.
 */
export function weaveShape(): Painting {
  const cross = (x: number, y: number): string =>
    `M${String(x - ARM)} ${String(y - ARM)}l${String(ARM * 2)} ${String(ARM * 2)}` +
    `M${String(x + ARM)} ${String(y - ARM)}l${String(-ARM * 2)} ${String(ARM * 2)}`;
  const quarter = WEAVE / 4;
  return {
    width: WEAVE,
    height: WEAVE,
    commands: [
      path(cross(quarter, quarter) + cross(quarter * 3, quarter * 3), {
        stroke: { color: MASK, width: WEAVE_THREAD },
      }),
    ],
  };
}
