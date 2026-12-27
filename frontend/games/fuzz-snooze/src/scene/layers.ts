import { keysOf } from "@fz/core/records";

/**
 * How many images each of a frame's lists of sprites has at first: about as
 * many as a busy frame draws of it, as a frame that draws more makes more.
 * The lists' order here is the order they are drawn in, back to front.
 */
export const SPRITES_AT_FIRST = {
  yawns: 5,
  sparks: 1,
  tufts: 32,
  rings: 16,
} as const satisfies Readonly<Record<string, number>>;

/** The lists of sprites a frame draws, back to front. */
export const SPRITE_LISTS = keysOf(SPRITES_AT_FIRST);

/** One of the lists of sprites a frame draws, such as "yawns". */
export type SpriteList = (typeof SPRITE_LISTS)[number];

/**
 * The layers the scene is drawn in, back to front: the sky and the rug, in
 * one, then the fuzzballs, then each list of sprites and the bolts, in the
 * order the frame gives them, and over them the edge along the sky's top,
 * from behind which all that comes in above it comes.
 */
export const LAYERS = [
  "sky",
  "fuzzballs",
  ...SPRITE_LISTS,
  "bolts",
  "lintel",
] as const;
