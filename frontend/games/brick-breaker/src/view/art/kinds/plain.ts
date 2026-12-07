import { type BrickArt, drawBrick, nameAt, slab, tinted } from "./kit";

const PLAIN_FRAMES = tinted("plain");

/** How a plain brick is drawn: its slab in each tint. */
export const PLAIN_ART: BrickArt = {
  frameOf: (brick) => nameAt(PLAIN_FRAMES, brick.tint),
  frames: (palette, scale) =>
    palette.tints.map((tint, i) =>
      drawBrick(nameAt(PLAIN_FRAMES, i), scale, (cell) => slab(cell, tint)),
    ),
};
