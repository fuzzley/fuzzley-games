import { BRICK_SLAB, slabFace } from "@fz/phaser/bricks";
import {
  type Area,
  type ArtScale,
  type DrawCommand,
  circle,
  polygon,
  rect,
  ring,
  roundRect,
} from "@fz/phaser/shapes";
import type { BricksPalette } from "../../colors/palette";
import {
  type BrickArt,
  kitLength,
  kitPoint,
  kitWidth,
  untintedArt,
} from "./kit";

/**
 * A key brick's key: its bow, a ring about a middle and its radius; how
 * wide the ring, its shaft and its teeth are; its shaft, from where to where
 * across; and its two teeth hanging from it, each from where across and how
 * long.
 */
const KEY = {
  bow: { middle: [64, 46], radius: 17 },
  line: 9,
  shaft: { from: 82, to: 146 },
  teeth: [
    { x: 118, length: 17 },
    { x: 137, length: 22 },
  ],
} as const;

/**
 * A gate's gold ends: how wide each is from the slab's side, how round its
 * outer corners are, and from how far in from that side the steel covers
 * it again, so its inner edge is straight.
 */
const GATE_ENDS = { width: 30, radius: 12, steelFrom: 18 } as const;

/** A gate's keyhole: its round top, a middle and a radius, and the slot below it, narrow at its top. */
const KEYHOLE = {
  middle: [100, 40],
  radius: 13,
  slot: [
    [94, 46],
    [106, 46],
    [111, 68],
    [89, 68],
  ],
} as const;

/** Returns a key brick's key, cut out in the marks' color: its bow, a ring, its shaft and its two teeth hanging from the shaft. */
function keyMarks(
  cell: Area,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const style = { color: palette.mark };
  const width = kitWidth(scale, KEY.line);
  const middle = kitPoint(cell, KEY.bow.middle);
  const shaft = middle.y - width / 2;
  const from = cell.x + kitLength(cell, KEY.shaft.from);
  const to = cell.x + kitLength(cell, KEY.shaft.to);
  return [
    ring(middle, kitLength(cell, KEY.bow.radius), { ...style, width }),
    rect({ x: from, y: shaft, width: to - from, height: width }, style),
    ...KEY.teeth.map(({ x, length }) =>
      rect(
        {
          x: cell.x + kitLength(cell, x),
          y: middle.y,
          width,
          height: kitLength(cell, length),
        },
        style,
      ),
    ),
  ];
}

/**
 * Returns a gate's marks over its steel slab: a gold end at each side, in
 * the key's color, round at its outer corners and square inside, and a
 * keyhole in the steel's dark line, so it reads as shut until a key opens
 * it.
 */
function gateMarks(cell: Area, palette: BricksPalette): readonly DrawCommand[] {
  const face = slabFace(cell, BRICK_SLAB);
  const end = kitLength(cell, GATE_ENDS.width);
  const steelFrom = kitLength(cell, GATE_ENDS.steelFrom);
  const ends = [face.x, face.x + face.width - end];
  const covers = [face.x + steelFrom, face.x + face.width - end];
  const hole = { color: palette.kindInks.steelLine };
  return [
    ...ends.map((x) =>
      roundRect({ ...face, x, width: end }, kitLength(cell, GATE_ENDS.radius), {
        color: palette.bricks.key,
      }),
    ),
    ...covers.map((x) =>
      rect(
        { ...face, x, width: end - steelFrom },
        { color: palette.bricks.gate },
      ),
    ),
    circle(
      kitPoint(cell, KEYHOLE.middle),
      kitLength(cell, KEYHOLE.radius),
      hole,
    ),
    polygon(
      KEYHOLE.slot.map((point) => kitPoint(cell, point)),
      hole,
    ),
  ];
}

/** How a key brick is drawn: a gold slab with a cut-out key. */
export const KEY_ART: BrickArt = untintedArt("key", keyMarks);

/** How a gate brick is drawn: a steel slab with gold ends and a dark keyhole. */
export const GATE_ART: BrickArt = untintedArt("gate", gateMarks);
