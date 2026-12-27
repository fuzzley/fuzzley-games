// The eyes every fuzzball wears, a frame for each look of them, drawn apart
// from the body so the scene can move them as a fuzzball looks about: the
// house's, at five of its faces, and one eye open, the game's own, made of
// an eye from each of two of the house's faces.

import { colorNumber } from "@fz/phaser/color";
import { type EyesStyle, kindMarks } from "@fz/phaser/fuzzball";
import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  ORIGIN,
  centered,
} from "@fz/phaser/shapes";
import { type EyeMark, FUZZBALL, eyesOf } from "@fz/style/fuzzball";
import { FILL } from "./fill";
import { EYES, type Eyes } from "./frame_names";

/** The house fuzzball's eyes' inks, which every fuzzball wears. */
const EYE_INKS: Pick<EyesStyle, "color" | "glint"> = {
  color: colorNumber(FUZZBALL.ink),
  glint: colorNumber(FUZZBALL.glint),
};

/** One eye open: the left one shut, as a blink has it, and the right one half open under its lid, as a sleepy face has it. */
const PEEK: readonly EyeMark[] = [
  ...eyesOf({ face: "blink", look: ORIGIN }).slice(0, 1),
  // A sleepy eye is two marks, its half and its lid.
  ...eyesOf({ face: "sleepy", look: ORIGIN }).slice(2),
];

/** Returns the marks of a look of the eyes, looking straight out, as the house lays out a face's. */
function marksOf(eyes: Eyes): readonly EyeMark[] {
  return eyes === "peek" ? PEEK : eyesOf({ face: eyes, look: ORIGIN });
}

/** Returns a look of the eyes, looking straight out, in device pixels at a scale whose unit is a width, about the body's middle: each of its lines a CSS pixel wide at least. */
export function eyesDrawing(
  eyes: Eyes,
  scale: ArtScale,
): readonly DrawCommand[] {
  const style = { ...EYE_INKS, leastLine: Math.ceil(scale.pixelRatio) };
  return kindMarks(marksOf(eyes), style, scale, FILL);
}

/** Returns the frame of each look of the eyes, at a scale. */
export function eyesFrames(scale: ArtScale): readonly ArtFrame[] {
  return EYES.map((eyes) => centered(`eyes-${eyes}`, eyesDrawing(eyes, scale)));
}
