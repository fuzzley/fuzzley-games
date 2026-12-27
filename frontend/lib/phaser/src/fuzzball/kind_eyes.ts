// The house fuzzball's eyes as the six kinds wear them: as large for a
// kind's body as the house's are for its own, and centered across it, where
// the house's mark has them a little to the right. A game bakes them
// looking straight out, in a frame of their own, which it moves by
// `kindEyesShift()` as its fuzzball looks about.

import {
  EYES_RIGHT,
  type EyeMark,
  FUZZBALL,
  type FuzzballFace,
  type FuzzballLook,
  eyesOf,
  lookOffset,
  restingLook,
} from "@fz/style/fuzzball";
import {
  type ArtScale,
  type DrawCommand,
  ORIGIN,
  type Point,
  shifted,
} from "../shapes";
import { type EyesStyle, faceCommands } from "./fuzzball";
import { KIND_BODY, KIND_SQUARE } from "./kind_art";

/**
 * Returns how many of a game's squares a unit of the house fuzzball's grid
 * is on a kind of fuzzball, whose square fills `fill` of the game's, 1 for
 * the whole of it: the unit its eyes, and a look's shift of them, are drawn
 * in.
 */
export function kindGrid(fill: number): number {
  return (fill * KIND_BODY) / FUZZBALL.body.r / KIND_SQUARE;
}

/** Says what a kind's eyes are drawn in, the least width of a face's lines always among it. */
export interface KindEyesStyle extends EyesStyle {
  /** The fewest device pixels a line of the face is drawn wide: a CSS pixel's, or more where a game shows the eyes smaller than it bakes them. */
  readonly leastLine: number;
}

/**
 * Returns the house fuzzball's eyes in a face as a kind wears them, centered
 * across its body and looking straight out, in a frame's device pixels
 * about its body's middle, at a scale whose unit is a game's square, of
 * which the kind's fills `fill`.
 */
export function kindEyes(
  face: FuzzballFace,
  style: KindEyesStyle,
  scale: ArtScale,
  fill: number,
): readonly DrawCommand[] {
  return kindMarks(eyesOf({ face, look: ORIGIN }), style, scale, fill);
}

/**
 * Returns marks of a game's own as a kind wears them, where and as large as
 * {@link kindEyes} draws the house's eyes: a face made of an eye from each
 * of two of the house's, or what lies about the eyes, such as brows.
 *
 * @param marks The marks in the order they are drawn, laid out as
 *   `eyesOf({ face, look: { x: 0, y: 0 } })` lays out a face of the house's
 *   looking straight out.
 */
export function kindMarks(
  marks: readonly EyeMark[],
  style: KindEyesStyle,
  scale: ArtScale,
  fill: number,
): readonly DrawCommand[] {
  const by = kindGrid(fill) * scale.unit;
  const centering = { x: -EYES_RIGHT * by, y: 0 };
  return faceCommands(by, style, marks).map((command) =>
    shifted(command, centering),
  );
}

/** Says how far a whole look shifts a kind's eyes across and down, on the house's grid, from where {@link kindEyes} draws them. */
export type KindEyesRange = Pick<FuzzballLook, "across" | "down">;

/**
 * Returns how far a kind's eyes shift, in a game's squares, of which the
 * kind's fills `fill`, from where {@link kindEyes} draws them as it looks a
 * way, or as its face's own look has them where it looks nowhere.
 */
export function kindEyesShift(
  look: Point,
  face: FuzzballFace,
  { across, down }: KindEyesRange,
  fill: number,
): Point {
  const looksNowhere = look.x === 0 && look.y === 0;
  const { x, y } = lookOffset(looksNowhere ? restingLook(face) : look, {
    across,
    down,
    // The eyes are drawn centered already.
    centered: false,
  });
  const grid = kindGrid(fill);
  return { x: x * grid, y: y * grid };
}
