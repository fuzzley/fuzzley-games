import {
  FUZZBALL_STRANDS,
  type Strand,
  eyesCommands,
  fuzzballCommands,
} from "../fuzzball";
import {
  type Area,
  type DrawCommand,
  type LineStyle,
  type Point,
  bandAlong,
  polygon,
  rect,
  shifted,
} from "../shapes";

/** Says what a caged friend is drawn in: its body and fur, and its eyes. */
export interface FriendInks {
  readonly body: number;
  readonly eyes: number;
}

/**
 * Returns the friend a cage holds, the fuzzball, about its body's middle, a
 * number of device pixels to a unit of its grid: its body and fur, then its
 * eyes.
 *
 * Its fur is the fuzzball's own unless given, as none where a cage is drawn
 * too small for strands a CSS pixel wide.
 */
export function cagedFriend(
  middle: Point,
  by: number,
  inks: FriendInks,
  fur: readonly Strand[] = FUZZBALL_STRANDS,
): readonly DrawCommand[] {
  return [
    ...fuzzballCommands(by, { color: inks.body, fur }),
    ...eyesCommands(by, { color: inks.eyes }),
  ].map((command) => shifted(command, middle));
}

/** Whether a cage stands whole or has taken a hit, which breaks a bar. */
export type CageLook = "whole" | "hit";

/**
 * Says how an end of a cage's broken bar is bent aside: from which end of
 * the bar it runs; how far down its area it bends; and where it ends, how
 * far aside of the bar and how far down the area, as shares of the area.
 */
export interface BrokenEnd {
  readonly from: "top" | "foot";
  readonly bend: number;
  readonly aside: number;
  readonly down: number;
}

/**
 * Says how a cage's bars stand in its area: the middles of those left of
 * its middle, as shares across it, which those right of it mirror; how far
 * down it their tops lie, as a share of it, their feet as far up from its
 * bottom; and the two ends of the bar a hit breaks, the first right of its
 * middle.
 */
export interface CageBars {
  readonly lefts: readonly number[];
  readonly top: number;
  readonly broken: readonly BrokenEnd[];
}

/**
 * Returns a cage's bars in an area, in a line's color and width, those
 * right of its middle as far from its right as those left of it from its
 * left: each standing whole, or the first right of the middle, once the
 * cage is hit, as its two ends, each bent aside. Each bar's edges lie on
 * whole pixels where the area's do and the line's width is whole.
 */
export function cageBars(
  area: Area,
  bars: CageBars,
  look: CageLook,
  style: LineStyle,
): readonly DrawCommand[] {
  const { color, width } = style;
  const top = Math.round(bars.top * area.height);
  const ends = { top, foot: area.height - top };
  const lefts = bars.lefts.map((across) =>
    Math.round(across * area.width - width / 2),
  );
  const all = [
    ...lefts,
    ...lefts.map((left) => area.width - left - width).reverse(),
  ];
  return all.flatMap((left, i): readonly DrawCommand[] => {
    const x = area.x + left;
    if (look === "whole" || i !== lefts.length) {
      return [
        rect(
          { x, y: area.y + ends.top, width, height: ends.foot - ends.top },
          { color },
        ),
      ];
    }
    const middle = x + width / 2;
    return bars.broken.map(({ from, bend, aside, down }) => {
      const points: readonly Point[] = [
        { x: middle, y: area.y + ends[from] },
        { x: middle, y: area.y + bend * area.height },
        { x: middle + aside * area.width, y: area.y + down * area.height },
      ];
      return polygon(bandAlong(points, width), { color });
    });
  });
}
