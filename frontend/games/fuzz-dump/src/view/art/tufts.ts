// The tufts of fluff a fuzzball throws as it goes, a frame for each kind in
// its ink, `@fz/phaser/fuzzball`'s tuft at the size the house draws it for
// its square, which the scene throws, turns and fades.

import { tuftOf } from "@fz/phaser/fuzzball";
import { type ArtFrame, type ArtScale, centered } from "@fz/phaser/shapes";
import { KIND_IDS } from "../../rules/clumps/shapes";
import type { ArtPalette } from "../colors/art_palette";
import { tuftFrame } from "./frame_names";
import { fuzzballPixels } from "./fuzzball_square";

/** Returns each kind's tuft in its ink in a palette at a scale, a frame each about its middle. */
export function tuftFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return KIND_IDS.map((kind) =>
    centered(
      tuftFrame(kind),
      fuzzballPixels(tuftOf(palette.kinds[kind]), scale),
    ),
  );
}
