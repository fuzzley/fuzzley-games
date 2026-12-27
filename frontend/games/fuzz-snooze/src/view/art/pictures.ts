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
import type { Eyes } from "./frame_names";
import type { Fuzzball } from "./fuzzballs";

/** Returns the name of a picture's frame in the atlas. */
function pictureOf<What extends SleeperKind | "you">(
  what: What,
): `picture-${What}` {
  return `picture-${what}`;
}

/**
 * The frame each picture is that the shell shows beside the canvas, as
 * {@link Pictures} holds them: each kind of sleeper asleep, and you awake,
 * each drawn whole, its eyes on its body, into the atlas beside the frames
 * the scene draws with.
 */
export const PICTURE_FRAMES = {
  sleepers: recordOf(SLEEPER_KINDS, pictureOf),
  you: pictureOf("you"),
} as const;

/** Holds a picture of each frame {@link PICTURE_FRAMES} names, as a `data:` URL, in the same records. */
export type Pictures = Pictured<typeof PICTURE_FRAMES>;

/** Returns a fuzzball's picture under a name: at rest in a pair of eyes, as the house seats it in its square, so it looks centered in its picture. */
function pictureFrame(
  name: string,
  fuzzball: Fuzzball,
  eyes: Eyes,
  palette: ArtPalette,
  scale: ArtScale,
): ArtFrame {
  const side = Math.ceil(FILL * scale.unit);
  const seat = seatOf(fuzzball);
  const middle = {
    x: side / 2 + seat.x * scale.unit,
    y: side / 2 + seat.y * scale.unit,
  };
  return {
    name,
    width: side,
    height: side,
    commands: [
      ...bodyDrawing(fuzzball, 0, palette, scale),
      ...eyesDrawing(eyes, scale),
    ].map((command) => shifted(command, middle)),
  };
}

/** Returns the frame of each picture, in a palette at a scale whose unit is a width: all of one size, so a page that shows them alike shows the fuzzballs to one scale. */
export function pictureFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [
    ...SLEEPER_KINDS.map((kind) =>
      pictureFrame(
        PICTURE_FRAMES.sleepers[kind],
        kind,
        "blink",
        palette,
        scale,
      ),
    ),
    pictureFrame(PICTURE_FRAMES.you, "you", "rest", palette, scale),
  ];
}
