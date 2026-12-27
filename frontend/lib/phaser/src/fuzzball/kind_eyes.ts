// The house fuzzball's eyes as the six kinds wear them: as large for a
// kind's body as the house's are for its own, and centered across it, where
// the house's mark has them a little to the right. A game bakes them
// looking straight out, in a frame of their own, which it moves by
// `kindEyesShift()` as its fuzzball looks about.

import {
  FUZZBALL,
  type FuzzballFace,
  type FuzzballLook,
  lookOffset,
  restingLook,
} from "@fz/style/fuzzball";
import {
  type ArtScale,
  type DrawCommand,
  type Point,
  shifted,
} from "../shapes";
import { type EyesStyle, eyesCommands } from "./fuzzball";
import { KIND_BODY, KIND_SQUARE } from "./kind_art";

/**
 * How far right of its body's middle the house's mark has its eyes, between
 * them, on its grid: as far left as `kindEyes()` moves them, and as a game
 * moves what it draws about them, such as brows.
 */
export const MARK_EYES_RIGHT: number =
  FUZZBALL.eyes.reduce((sum, eye) => sum + eye.cx - FUZZBALL.body.cx, 0) /
  FUZZBALL.eyes.length;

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
 * about its body's middle, at a scale whose unit is a game's square.
 *
 * @param grid How many of the game's squares a unit of the house's grid is,
 *   from {@link kindGrid}.
 */
export function kindEyes(
  face: FuzzballFace,
  style: KindEyesStyle,
  scale: ArtScale,
  grid: number,
): readonly DrawCommand[] {
  const by = grid * scale.unit;
  const centering = { x: -MARK_EYES_RIGHT * by, y: 0 };
  return eyesCommands(by, style, { face, look: { x: 0, y: 0 } }).map(
    (command) => shifted(command, centering),
  );
}

/** Says how far a whole look shifts a kind's eyes, on the house's grid, from where {@link kindEyes} draws them, so it never centers them a second time. */
export interface KindEyesRange extends FuzzballLook {
  readonly centered: false;
}

/**
 * Returns how far a kind's eyes shift, in a game's squares, from where
 * {@link kindEyes} draws them as it looks a way, or as its face's own look
 * has them where it looks nowhere.
 *
 * @param grid How many of the game's squares a unit of the house's grid is,
 *   from {@link kindGrid}.
 */
export function kindEyesShift(
  look: Point,
  face: FuzzballFace,
  range: KindEyesRange,
  grid: number,
): Point {
  const looksNowhere = look.x === 0 && look.y === 0;
  const { x, y } = lookOffset(looksNowhere ? restingLook(face) : look, range);
  return { x: x * grid, y: y * grid };
}
