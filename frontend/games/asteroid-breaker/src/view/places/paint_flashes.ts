import {
  type Area,
  type PaintCommand,
  type Point,
  rect,
} from "@fz/phaser/shapes";
import { KICK_CSS_PX, SHAKE_CSS_PX } from "../effects/flourishes/timing";
import type { PlaceColors } from "./colors";
import type { Flicker, Line, Mark, Soft } from "./marks";
import { FLICKER_LIFT } from "./motion";
import {
  type Brush,
  type PlaceFrame,
  brushOf,
  marksCommands,
  nearCommands,
  starCommands,
  vignetteCommands,
} from "./paint_backdrop";
import type { Backdrop } from "./places";

// A place's full composed art (`PlaceArt`) and its flickering landmark flashes,
// built over `paint_backdrop.ts`'s static layer painters.

/**
 * Describes what a flicker adds to a place at its height: its marks, as much
 * stronger again as they then show, which the painter shows between the
 * front and what stands before the flickers, as strongly as the flicker is,
 * so a billow before a fork hides its light as it hides the fork.
 */
export interface Flash {
  readonly flicker: Flicker;
  /** Where it lies on the field, in whole device pixels. */
  readonly area: Area;
  /** Its marks, lifted, from the area's top left corner. */
  readonly commands: readonly PaintCommand[];
}

/**
 * Describes a place painted in three pictures, or four where it flickers,
 * and its flashes: what stays, under all; the nearer stars, which slide;
 * what stands before them; and, apart, what stands before the flashes.
 *
 * Every picture but the nearer stars reaches a bleed past each edge of the
 * field, painted from that far up and left of its top left corner, so a
 * field's camera kicked or shaken never shows past them.
 */
export interface PlaceArt {
  /** How far past each edge of the field `back`, `front` and `over` reach, in whole device pixels. */
  readonly bleed: number;
  /** The field's color, the far wash and the far stars, opaque, over the field and its bleed. */
  readonly back: readonly PaintCommand[];
  /** The nearer stars, a tile as wide and tall as the field, from its top left corner. */
  readonly near: readonly PaintCommand[];
  /**
   * The landmark, the air and the vignette, over the field and its bleed;
   * where the place flashes, only the landmark behind what stands before
   * its flickers.
   */
  readonly front: readonly PaintCommand[];
  /**
   * Where the place flashes, what stands before its flickers, over the
   * field and its bleed: the landmark's billows and faces from the first
   * after its first flicker on, the air and the vignette; else nothing.
   */
  readonly over: readonly PaintCommand[];
  /** What each flicker of the landmark adds at its height, one for each. */
  readonly flashes: readonly Flash[];
}

/** The most flashes any place's art has, on any field: the Storm's, one for each fork. */
export const MOST_FLASHES = 2;

/**
 * How far past each edge of the field a place's pictures but the nearer
 * stars are painted, in CSS pixels: as far as a kick and a shake together
 * scroll the field's camera.
 */
export const BLEED_CSS_PX = KICK_CSS_PX + SHAKE_CSS_PX;

/** How far a flash's area reaches past its marks, in device pixels, for their edges' pixels. */
const FLASH_MARGIN = 2;

/**
 * Returns the corners of what a mark that may flicker reaches over, in
 * field units: a soft shape's bounds as it is turned, and each of a line's
 * points grown by its width.
 */
function flickerCorners(mark: Soft | Line): Point[] {
  if (mark.kind === "soft") {
    const { at, rx, ry, turn } = mark;
    const across = Math.hypot(rx * Math.cos(turn), ry * Math.sin(turn));
    const down = Math.hypot(rx * Math.sin(turn), ry * Math.cos(turn));
    return [
      { x: at.x - across, y: at.y - down },
      { x: at.x + across, y: at.y + down },
    ];
  }
  const { width } = mark;
  return mark.points.flatMap(({ x, y }) => [
    { x: x - width, y: y - width },
    { x: x + width, y: y + width },
  ]);
}

/**
 * Returns the area a flicker's marks reach over, in whole device pixels on
 * the field, no further than a bleed past its edges, or null where none of
 * them shows there.
 */
function flashArea(
  backdrop: Backdrop,
  flicker: Flicker,
  frame: PlaceFrame,
  bleed: number,
): Area | null {
  const corners = backdrop.landmark
    .filter(
      (mark): mark is Soft | Line =>
        "flicker" in mark && mark.flicker === flicker,
    )
    .flatMap(flickerCorners);
  const xs = corners.map(({ x }) => x * frame.unit);
  const ys = corners.map(({ y }) => y * frame.unit);
  const left = Math.max(-bleed, Math.floor(Math.min(...xs)) - FLASH_MARGIN);
  const top = Math.max(-bleed, Math.floor(Math.min(...ys)) - FLASH_MARGIN);
  const right = Math.min(
    frame.width + bleed,
    Math.ceil(Math.max(...xs)) + FLASH_MARGIN,
  );
  const bottom = Math.min(
    frame.height + bleed,
    Math.ceil(Math.max(...ys)) + FLASH_MARGIN,
  );
  if (right <= left || bottom <= top) return null;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Returns each flicker of a place's landmark once, in the order its marks first take them. */
function flickersOf(backdrop: Backdrop): Flicker[] {
  const flickers: Flicker[] = [];
  for (const mark of backdrop.landmark) {
    if ("flicker" in mark && !flickers.includes(mark.flicker)) {
      flickers.push(mark.flicker);
    }
  }
  return flickers;
}

/** Returns what a flicker adds to a place's landmark at its height: its marks, lifted. */
function flashCommands(
  backdrop: Backdrop,
  flicker: Flicker,
  brush: Brush,
): PaintCommand[] {
  const flickering = backdrop.landmark.filter(
    (mark) => "flicker" in mark && mark.flicker === flicker,
  );
  return marksCommands(flickering, "landmark", {
    ...brush,
    lift: FLICKER_LIFT,
  });
}

/**
 * Returns where what stands before a landmark's flickers starts: its first
 * billow or face after its first mark that flickers, or its end where none
 * follows one, or none flickers.
 */
function beforeFlickers(landmark: readonly Mark[]): number {
  const first = landmark.findIndex((mark) => "flicker" in mark);
  const solid = landmark.findIndex(
    (mark, i) =>
      first >= 0 && i > first && (mark.kind === "bank" || mark.kind === "flat"),
  );
  return solid < 0 ? landmark.length : solid;
}

/**
 * Returns a place painted in a palette at a frame: the pictures the field
 * shows it in, and what each flicker of its landmark adds at its height,
 * over the area its marks reach.
 */
export function placeArt(
  backdrop: Backdrop,
  colors: PlaceColors,
  frame: PlaceFrame,
): PlaceArt {
  const brush = brushOf(backdrop, colors, frame);
  const bleed = Math.ceil(BLEED_CSS_PX * frame.pixelRatio);
  const bled = { ...brush, origin: { x: -bleed, y: -bleed } };
  const flashes = flickersOf(backdrop).flatMap((flicker): Flash[] => {
    const area = flashArea(backdrop, flicker, frame, bleed);
    if (!area) return [];
    const origin = { x: area.x, y: area.y };
    return [
      {
        flicker,
        area,
        commands: flashCommands(backdrop, flicker, { ...brush, origin }),
      },
    ];
  });
  const split = beforeFlickers(backdrop.landmark);
  const front = marksCommands(
    backdrop.landmark.slice(0, split),
    "landmark",
    bled,
  );
  const over = [
    ...marksCommands(backdrop.landmark.slice(split), "landmark", bled),
    ...marksCommands(backdrop.air, "landmark", bled),
    ...vignetteCommands(backdrop, bled, frame),
  ];
  const flashing = flashes.length > 0;
  return {
    bleed,
    back: [
      rect(
        {
          x: 0,
          y: 0,
          width: frame.width + 2 * bleed,
          height: frame.height + 2 * bleed,
        },
        { color: colors.field },
      ),
      ...marksCommands(backdrop.wash, "wash", bled),
      ...starCommands(backdrop, "far", bled, frame),
    ],
    near: nearCommands(backdrop, brush, frame),
    // A place with no flash needs no picture apart for what stands before
    // one, so its front holds it.
    front: flashing ? front : [...front, ...over],
    over: flashing ? over : [],
    flashes,
  };
}
