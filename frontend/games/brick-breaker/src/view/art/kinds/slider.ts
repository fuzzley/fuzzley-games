import { keysOf } from "@fz/core/records";
import {
  type Area,
  type ArtScale,
  type DrawCommand,
  stroke,
} from "@fz/phaser/shapes";
import { type BricksPalette, tintAt } from "../../colors/palette";
import {
  type BrickArt,
  KIT,
  drawBrick,
  kitPoint,
  kitWidth,
  nameAt,
  slab,
  tinted,
} from "./kit";

/**
 * A slider's three chevrons, the last the way it heads, which is lit: where
 * the middle of each lies across from the brick's middle, the way it heads;
 * how far its point reaches ahead of its middle and its ends behind it; its
 * top's, its point's and its foot's places down; and how wide its line is.
 */
const CHEVRONS = {
  middles: [-34, 0, 34],
  reach: 9,
  top: 30,
  point: 46,
  foot: 62,
  line: 8,
} as const;

/** The ways a slider heads along its row, by its brick's `heading`: 1 right and -1 left. */
const SLIDER_WAYS = { right: 1, left: -1 } as const;

/** Names a way a slider heads. */
type SliderWay = keyof typeof SLIDER_WAYS;

/** A slider's frames, heading each way, in each tint. */
const SLIDER_FRAMES: Readonly<Record<SliderWay, readonly string[]>> = {
  right: tinted("slider-right"),
  left: tinted("slider-left"),
};

/** Returns the way a slider heads, by its brick's `heading`; it throws for a heading no level lays. */
function wayOf(heading: number): SliderWay {
  const way = keysOf(SLIDER_WAYS).find((each) => SLIDER_WAYS[each] === heading);
  if (!way) throw new Error(`No slider heads ${String(heading)}.`);
  return way;
}

/**
 * Returns a slider's chevrons, pointing the way it heads, 1 right or -1
 * left, each a line round at its ends and its point: the last, the way it
 * heads, lit in the marks' color, and those trailing it in the trail's ink.
 *
 * They lie on no rail, where the kit draws one across the cell: a rail in
 * the brick's frame would slide with it.
 */
function sliderMarks(
  cell: Area,
  heading: number,
  trail: number,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const { middles, reach, top, point, foot, line } = CHEVRONS;
  const width = kitWidth(scale, line);
  const lit = middles.at(-1);
  return middles.flatMap((middle) => {
    const across = (by: number): number =>
      KIT.width / 2 + heading * (middle + by);
    return stroke(
      [
        kitPoint(cell, [across(-reach), top]),
        kitPoint(cell, [across(reach), point]),
        kitPoint(cell, [across(-reach), foot]),
      ],
      { color: middle === lit ? palette.mark : trail, width },
    );
  });
}

/** How a slider brick is drawn: a tinted slab with three chevrons pointing the way it heads. */
export const SLIDER_ART: BrickArt = {
  frameOf: (brick) => nameAt(SLIDER_FRAMES[wayOf(brick.heading)], brick.tint),
  frames: (palette, scale) =>
    keysOf(SLIDER_WAYS).flatMap((way) =>
      palette.tints.map((tint, i) =>
        drawBrick(nameAt(SLIDER_FRAMES[way], i), scale, (cell) => [
          ...slab(cell, tint),
          ...sliderMarks(
            cell,
            SLIDER_WAYS[way],
            tintAt(palette.sliderTrails, i),
            palette,
            scale,
          ),
        ]),
      ),
    ),
};
