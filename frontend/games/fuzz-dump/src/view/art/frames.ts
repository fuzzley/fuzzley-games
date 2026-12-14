import { FUZZBALL_INKS } from "@fz/phaser/color";
import { kindInks } from "@fz/phaser/fuzzball";
import { type ArtFrame, type ArtScale, circle } from "@fz/phaser/shapes";
import { FUZZBALL_FACES } from "@fz/style/fuzzball";
import { KIND_IDS } from "../../rules/clumps/shapes";
import type { TrayPalette } from "../colors/palette";
import { LIFTS, eyesFrame, kindFrame } from "./frame_names";

/**
 * Returns the atlas's frames in a palette, at a scale whose unit is a
 * square's side in device pixels, for the scene to bake.
 *
 * Stand-in (A1): each kind a plain disc a square across, in its ink for a
 * light palette, its fur at rest and on end alike, and the eyes at every face
 * drawn as nothing.
 */
export function artFrames(
  _palette: TrayPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  const side = Math.ceil(scale.unit);
  const middle = { x: side / 2, y: side / 2 };
  const inks = kindInks(FUZZBALL_INKS.light);
  return [
    ...KIND_IDS.flatMap((kind) =>
      LIFTS.map((lift) => ({
        name: kindFrame(kind, lift),
        width: side,
        height: side,
        commands: [circle(middle, side / 2, { color: inks[kind] })],
      })),
    ),
    ...FUZZBALL_FACES.map((face) => ({
      name: eyesFrame(face),
      width: side,
      height: side,
      commands: [],
    })),
  ];
}
