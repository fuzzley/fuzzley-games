import {
  type CageBars,
  type CageLook,
  cageBars,
  cagedFriend,
  showsDetail,
} from "@fz/phaser/bricks";
import { FUZZBALL_STRANDS } from "@fz/phaser/fuzzball";
import {
  type Area,
  type ArtScale,
  type DrawCommand,
  roundRect,
} from "@fz/phaser/shapes";
import { nextFriendInk } from "../../../rules/paddle/balls";
import { BRICK_WIDTH, FRIEND_INKS } from "../../../rules/tuning";
import type { BricksPalette } from "../../colors/palette";
import {
  type BrickArt,
  type KitPoint,
  crackOf,
  drawBrick,
  kitLength,
  kitPoint,
  kitWidth,
  nameAt,
  slab,
} from "./kit";

/**
 * A cage's inside, behind its bars, cut out in the marks' color, where the
 * kit tints it a little toward the steel, so the bars and the friend keep
 * their contrast against it in a light palette: its edge and how round its
 * corners are.
 */
const CAGE_INSIDE = {
  x: 14,
  y: 14,
  width: 172,
  height: 64,
  radius: 5,
} as const;

/** The middles of a cage's bars left of its middle, which those right of it mirror, and how wide each is. */
const CAGE_BARS = { lefts: [34, 60, 87], width: 7 } as const;

/**
 * The two ends of the bar a hit breaks, the first right of the cage's
 * middle: from which end of the bar each runs, how far down the brick it
 * bends, and where it ends, how far aside of the bar and how far down.
 */
const BENT_BAR = [
  { from: "top", bend: 26, aside: 12, down: 38 },
  { from: "foot", bend: 68, aside: -10, down: 58 },
] as const;

/** Returns where a place across the kit's box lies across a cage's inside, as a share of it. */
function acrossInside(x: number): number {
  return (x - CAGE_INSIDE.x) / CAGE_INSIDE.width;
}

/** Returns where a place down the kit's box lies down a cage's inside, as a share of it. */
function downInside(y: number): number {
  return (y - CAGE_INSIDE.y) / CAGE_INSIDE.height;
}

/** How a cage's bars stand in its inside, as `cageBars()` takes them, from the top of it to its foot. */
const CAGE_BARS_IN: CageBars = {
  lefts: CAGE_BARS.lefts.map(acrossInside),
  top: 0,
  broken: BENT_BAR.map(({ from, bend, aside, down }) => ({
    from,
    bend: downInside(bend),
    aside: aside / CAGE_INSIDE.width,
    down: downInside(down),
  })),
};

/** The crack a hit leaves in a cage's frame, down from its top edge to its inside. */
const CAGE_CRACK: readonly KitPoint[] = [
  [150, 3],
  [144, 9],
  [153, 13],
];

/** The friend a cage holds: its body's middle, and how many of the kit's units a unit of the fuzzball's grid is. */
const CAGED_FRIEND = { middle: [100, 47], grid: 2.35 } as const;

/** A cage's frames, as it stands, for each friend's ink it may hold. */
const CAGE_FRAMES: Readonly<Record<CageLook, readonly string[]>> = {
  whole: Array.from({ length: FRIEND_INKS }, (_, ink) => `cage-${String(ink)}`),
  hit: Array.from(
    { length: FRIEND_INKS },
    (_, ink) => `cage-hit-${String(ink)}`,
  ),
};

/** Returns a cage's inside in its cell, its edges on whole pixels. */
function cageInside(cell: Area): Area {
  const left = Math.round(kitLength(cell, CAGE_INSIDE.x));
  const top = Math.round(kitLength(cell, CAGE_INSIDE.y));
  const right = Math.round(kitLength(cell, CAGE_INSIDE.x + CAGE_INSIDE.width));
  const foot = Math.round(kitLength(cell, CAGE_INSIDE.y + CAGE_INSIDE.height));
  return {
    x: cell.x + left,
    y: cell.y + top,
    width: right - left,
    height: foot - top,
  };
}

/**
 * Returns a cage's marks over its slab: its inside, cut out in the marks'
 * color; the friend it holds, in that friend's ink; its bars, whole or with
 * one broken once it is hit; and, hit, a crack in its frame, where it is
 * drawn large enough.
 */
function cageMarks(
  cell: Area,
  look: CageLook,
  friend: number,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const detail = showsDetail(scale, BRICK_WIDTH);
  const inside = cageInside(cell);
  return [
    roundRect(inside, kitLength(cell, CAGE_INSIDE.radius), {
      color: palette.mark,
    }),
    ...cagedFriend(
      kitPoint(cell, CAGED_FRIEND.middle),
      kitLength(cell, CAGED_FRIEND.grid),
      { body: friend, eyes: palette.mark },
      detail ? FUZZBALL_STRANDS : [],
    ),
    ...cageBars(inside, CAGE_BARS_IN, look, {
      color: palette.bricks.cage,
      width: kitWidth(scale, CAGE_BARS.width),
    }),
    ...(look === "hit" && detail
      ? [crackOf(cell, CAGE_CRACK, palette, scale)]
      : []),
  ];
}

/** How a cage brick is drawn: bars over the friend it frees next, one bar bent once hit. */
export const CAGE_ART: BrickArt = {
  frameOf: (brick, field) =>
    nameAt(
      CAGE_FRAMES[brick.hits < brick.whole ? "hit" : "whole"],
      nextFriendInk(field.friendsFreed),
    ),
  frames: (palette, scale) =>
    (["whole", "hit"] as const).flatMap((look) =>
      palette.friendInks.map((friend, ink) =>
        drawBrick(nameAt(CAGE_FRAMES[look], ink), scale, (cell) => [
          ...slab(cell, palette.bricks.cage),
          ...cageMarks(cell, look, friend, palette, scale),
        ]),
      ),
    ),
};
