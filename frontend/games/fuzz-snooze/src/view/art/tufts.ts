// The tufts of fur a woken sleeper leaves behind, a frame for each kind: the
// house's tuft in the kind's ink, as large for its fur as the house throws
// one.

import { onSquare, tuftOf } from "@fz/phaser/fuzzball";
import { type ArtFrame, type ArtScale, centered } from "@fz/phaser/shapes";
import { SLEEPER_KINDS } from "../../rules/flocks/kinds";
import type { ArtPalette } from "../colors/art_palette";
import { FILL } from "./fill";
import { TUFTS } from "./frame_names";

/** Returns each kind of sleeper's tuft about its middle, in a palette at a scale whose unit is a width. */
export function tuftFrames(
  { fur }: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return SLEEPER_KINDS.map((kind) =>
    centered(TUFTS[kind], onSquare(tuftOf(fur[kind]), scale, FILL)),
  );
}
