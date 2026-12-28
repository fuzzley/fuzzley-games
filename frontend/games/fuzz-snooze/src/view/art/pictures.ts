import { recordOf } from "@fz/core/records";
import {
  type ArtFrame,
  type ArtScale,
  type Pictured,
  shifted,
} from "@fz/phaser/shapes";
import { SLEEPER_KINDS, type SleeperKind } from "../../rules/flocks/kinds";
import type { ArtPalette } from "../colors/art_palette";
import { bodyDrawing, seatOf } from "./bodies";
import { eyesDrawing } from "./eyes";
import { FILL } from "./fill";

/** Returns the name of a kind of sleeper's picture in the atlas. */
function pictureOf<Kind extends SleeperKind>(kind: Kind): `picture-${Kind}` {
  return `picture-${kind}`;
}

/**
 * The frame each picture is that the shell shows beside the canvas, as
 * {@link Pictures} holds them: each kind of sleeper asleep, drawn whole, its
 * eyes on its body, into the atlas beside the frames the scene draws with.
 */
export const PICTURE_FRAMES = recordOf(SLEEPER_KINDS, pictureOf);

/** Holds a picture of each frame {@link PICTURE_FRAMES} names, as a `data:` URL, by the same kinds. */
export type Pictures = Pictured<typeof PICTURE_FRAMES>;

/** Returns a kind of sleeper's picture: asleep and at rest, as the house seats it in its square, so it looks centered in its picture. */
function pictureFrame(
  kind: SleeperKind,
  palette: ArtPalette,
  scale: ArtScale,
): ArtFrame {
  const side = Math.ceil(FILL * scale.unit);
  const seat = seatOf(kind);
  const middle = {
    x: side / 2 + seat.x * scale.unit,
    y: side / 2 + seat.y * scale.unit,
  };
  return {
    name: PICTURE_FRAMES[kind],
    width: side,
    height: side,
    commands: [
      ...bodyDrawing(kind, 0, palette, scale),
      ...eyesDrawing("blink", scale),
    ].map((command) => shifted(command, middle)),
  };
}

/** Returns the frame of each picture, in a palette at a scale whose unit is a width: all of one size, so a page that shows them alike shows the fuzzballs to one scale. */
export function pictureFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return SLEEPER_KINDS.map((kind) => pictureFrame(kind, palette, scale));
}
