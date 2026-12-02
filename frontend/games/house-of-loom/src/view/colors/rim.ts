// Mid-tone fur wears a rim, by the owner's decision: a dye that is not
// pale, and whose main color is under FUR_STANDS_OUT against the palette's
// Plain backdrop, gives its fur a thin rim in its dark shade, which a
// deeper backdrop would not help, being no paler than it. The rim goes with
// the dye, worked out from the palette in use, as the design's
// art/palette.mjs works it out from its own two, so it never comes and goes
// as the backdrop changes.

import { recordOf } from "@fz/core/records";
import { DYE_IDS, type DyeId } from "../../rules/catalog/dyes";
import type { DyeInks } from "../art/art_palette";
import { FUR_STANDS_OUT, PALE, contrast, luminance } from "./deepen";

/** Returns whether fur of a dye wears a rim on a palette whose Plain backdrop is a color: where it is not pale, and would not stand out from it. */
function faint(dye: DyeInks, plain: number): boolean {
  return (
    luminance(dye.main) <= PALE && contrast(dye.main, plain) < FUR_STANDS_OUT
  );
}

/** Returns dyes, each with a rim in its dark shade where its fur would not stand out from the Plain backdrop, a color. */
export function rimmed(
  dyes: Readonly<Record<DyeId, DyeInks>>,
  plain: number,
): Readonly<Record<DyeId, DyeInks>> {
  return recordOf(DYE_IDS, (id) => {
    const dye = dyes[id];
    return faint(dye, plain) ? { ...dye, rim: dye.dark } : dye;
  });
}
