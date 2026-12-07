import { recordOf } from "@fz/core/records";
import { showsDetail } from "@fz/phaser/bricks";
import {
  type Area,
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  type Point,
  lineWidth,
  polygon,
  roundRect,
  widthOf,
} from "@fz/phaser/shapes";
import {
  CAPSULE_IDS,
  type CapsuleId,
  type CapsuleTone,
  capsule,
} from "../../rules/catalog/capsules";
import { BRICK_WIDTH, CAPSULE_HEIGHT, CAPSULE_WIDTH } from "../../rules/tuning";
import type { BricksPalette } from "../colors/palette";
import { SYMBOLS } from "./symbols";

/**
 * Describes a capsule as drawn: its size, its outline's width, and its
 * outline's, its body's, its lip's and its shine's colors.
 */
export interface CapsuleShape {
  readonly width: number;
  readonly height: number;
  readonly line: number;
  readonly outline: number;
  readonly body: number;
  readonly lip: number;
  readonly shine: number;
}

/**
 * Says how a capsule is drawn: its outline, its lip, its body and a good
 * one's shine, filling its frame, and the square its symbol takes.
 */
export interface CapsuleLook {
  readonly commands: readonly DrawCommand[];
  readonly symbol: Area;
}

/** Draws a capsule at a scale, and says where its symbol goes. */
export type DrawCapsule = (shape: CapsuleShape, scale: ArtScale) => CapsuleLook;

/** How wide a tag is, in field units. */
const TAG_SIZE = 0.8;

/**
 * Capsule proportions in an 80-unit-tall coordinate space: how far its lip
 * lies below its body (good and bad), its shine offset and height, how far
 * a bad capsule's ends point, and how wide its symbol is.
 */
const KIT_CAPSULE = {
  height: 80,
  drop: { good: 6, bad: 8 },
  shine: { below: 6, height: 7 },
  point: 22,
  symbol: 40,
} as const;

/**
 * How much of its face's height a capsule's symbol takes where a brick is
 * too small for its finest detail, and its shine is left out.
 */
const SYMBOL_SHARE = 0.85;

// Made once, so finding a frame's name makes nothing.
/** Each capsule's falling frame name, by id. */
export const CAPSULE_FRAMES: Readonly<Record<CapsuleId, string>> = recordOf(
  CAPSULE_IDS,
  (id) => `capsule-${id}`,
);

const TAG_FRAMES: Readonly<Record<CapsuleId, string>> = recordOf(
  CAPSULE_IDS,
  (id) => `tag-${id}`,
);

/**
 * How each tone of capsule is drawn, as the kit draws it: a good one a pill
 * with a shine along its top, a bad one pointed at each end, each on a lip
 * that shows below it, outlined, its symbol about its middle.
 */
export const CAPSULE_ART = {
  good: (shape, scale) => {
    const { width, height, line, outline, body, lip, shine } = shape;
    const drop = capsuleDrop(KIT_CAPSULE.drop.good, scale);
    const face = faceOf(shape, drop);
    const detail = showsDetail(scale, BRICK_WIDTH);
    const shineArea = {
      x: width / 4,
      y: line + kitLength(KIT_CAPSULE.shine.below, height),
      width: width / 2,
      height: kitLength(KIT_CAPSULE.shine.height, height),
    };
    return {
      commands: [
        roundRect({ x: 0, y: 0, width, height }, height / 2, {
          color: outline,
        }),
        roundRect({ ...face, y: face.y + drop }, face.height / 2, {
          color: lip,
        }),
        roundRect(face, face.height / 2, { color: body }),
        ...(detail
          ? [roundRect(shineArea, shineArea.height / 2, { color: shine })]
          : []),
      ],
      // Below its shine, it sits at the pill's middle rather than its face's.
      symbol: symbolSquare(
        shape,
        detail,
        face,
        detail ? height / 2 : face.y + face.height / 2,
      ),
    };
  },
  bad: (shape, scale) => {
    const { width, height, line, outline, body, lip } = shape;
    const drop = capsuleDrop(KIT_CAPSULE.drop.bad, scale);
    const point = kitLength(KIT_CAPSULE.point, height);
    const half = height / 2;
    // Where the outline's slanted edges lie a line's width in: where they
    // meet its middle, and where they meet its top and its foot.
    const tip = (line * Math.hypot(point, half)) / half;
    const corner = point + tip - (point * line) / half;
    const face = faceOf(shape, drop);
    // The face's ends point at a line's width in from the outline's upper
    // edges, its lip's from its lower ones, as the lip lies `drop` below.
    const facePoints = (by: number): readonly Point[] => {
      const top = face.y + by;
      const foot = top + face.height;
      const middle = (top + foot) / 2;
      const end = tip + (point * drop) / height;
      return [
        { x: corner, y: top },
        { x: width - corner, y: top },
        { x: width - end, y: middle },
        { x: width - corner, y: foot },
        { x: corner, y: foot },
        { x: end, y: middle },
      ];
    };
    return {
      commands: [
        polygon(
          [
            { x: point, y: 0 },
            { x: width - point, y: 0 },
            { x: width, y: half },
            { x: width - point, y: height },
            { x: point, y: height },
            { x: 0, y: half },
          ],
          { color: outline },
        ),
        polygon(facePoints(drop), { color: lip }),
        polygon(facePoints(0), { color: body }),
      ],
      symbol: symbolSquare(
        shape,
        showsDetail(scale, BRICK_WIDTH),
        face,
        face.y + face.height / 2,
      ),
    };
  },
} as const satisfies Readonly<Record<CapsuleTone, DrawCapsule>>;

/**
 * Returns how far a capsule's lip lies below its body, in whole device
 * pixels, a CSS pixel at least, so a bad one's gold shows at any size.
 */
function capsuleDrop(kit: number, scale: ArtScale): number {
  return widthOf((kit * CAPSULE_HEIGHT) / KIT_CAPSULE.height, scale);
}

/**
 * Returns the box a capsule's face fills: a line's width in from its
 * outline, and short of its foot by its lip, which shows below.
 */
function faceOf({ width, height, line }: CapsuleShape, drop: number): Area {
  return {
    x: line,
    y: line,
    width: width - 2 * line,
    height: height - 2 * line - drop,
  };
}

/** Returns a length of the kit's capsule on a capsule so many device pixels tall. */
function kitLength(length: number, height: number): number {
  return (length * height) / KIT_CAPSULE.height;
}

/**
 * Returns the square a capsule's symbol takes, about a point down its
 * middle: as wide as the kit's, half the capsule's height, or, where a brick
 * is too small for its finest detail, {@link SYMBOL_SHARE} of its face's
 * height, so it still reads.
 */
function symbolSquare(
  { width, height }: CapsuleShape,
  detail: boolean,
  face: Area,
  middle: number,
): Area {
  const side = detail
    ? kitLength(KIT_CAPSULE.symbol, height)
    : face.height * SYMBOL_SHARE;
  return {
    x: (width - side) / 2,
    y: middle - side / 2,
    width: side,
    height: side,
  };
}

/** Returns the name of a capsule's frame, as it falls. */
export function capsuleFrame(id: CapsuleId): string {
  return CAPSULE_FRAMES[id];
}

/** Returns the name of a capsule's tag, under the paddle while its effect lasts. */
export function tagFrame(id: CapsuleId): string {
  return TAG_FRAMES[id];
}

/** Returns how a capsule of a tone is drawn in a palette at a scale: its size in whole device pixels, its outline's width and its colors. */
export function capsuleShape(
  tone: CapsuleTone,
  palette: BricksPalette,
  scale: ArtScale,
): CapsuleShape {
  return {
    width: Math.round(CAPSULE_WIDTH * scale.unit),
    height: Math.round(CAPSULE_HEIGHT * scale.unit),
    line: lineWidth(scale),
    outline: palette.outline,
    body: palette.capsules[tone],
    lip: palette.capsuleLips[tone],
    shine: palette.capsuleShine,
  };
}

/** Returns a capsule's frame: its tone's shape and color, outlined, with its symbol. */
function capsuleArt(
  id: CapsuleId,
  palette: BricksPalette,
  scale: ArtScale,
): ArtFrame {
  const { tone } = capsule(id);
  const shape = capsuleShape(tone, palette, scale);
  const { commands, symbol } = CAPSULE_ART[tone](shape, scale);
  return {
    name: CAPSULE_FRAMES[id],
    width: shape.width,
    height: shape.height,
    commands: [
      ...commands,
      ...SYMBOLS[id](symbol, { color: palette.mark, width: shape.line }),
    ],
  };
}

/** Returns a capsule's tag: its symbol alone, in its tone's color. */
function tagArt(
  id: CapsuleId,
  palette: BricksPalette,
  scale: ArtScale,
): ArtFrame {
  const side = Math.round(TAG_SIZE * scale.unit);
  return {
    name: TAG_FRAMES[id],
    width: side,
    height: side,
    commands: SYMBOLS[id](
      { x: 0, y: 0, width: side, height: side },
      { color: palette.capsules[capsule(id).tone], width: lineWidth(scale) },
    ),
  };
}

/** Returns the frames of every capsule and its effect tag. */
export function capsuleFrames(
  palette: BricksPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [
    ...CAPSULE_IDS.map((id) => capsuleArt(id, palette, scale)),
    ...CAPSULE_IDS.map((id) => tagArt(id, palette, scale)),
  ];
}
