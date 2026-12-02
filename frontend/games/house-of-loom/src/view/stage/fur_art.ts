// The fur as a frame shows it, as the design's dollSvg() draws it but for
// a hat's press: the look's cut, dye and pattern, at the frame's charge,
// its tufts leaning as it sways, and standing out as far as its trim; and a
// new dye or pattern soaking up it as stageSvg()'s wipe draws it.

import { group } from "@fz/phaser/shapes";
import type { Look } from "../../rules/look/look";
import type { ArtPalette } from "../art/art_palette";
import { type Press, body } from "../art/doll";
import type { Art } from "../art/kit";
import type { MomentFrame } from "../moment/moment";
import { soakClip } from "./poses";

/** The second dye a pattern takes where the look gives none, as dollSvg() dyes it. */
const SECOND = "cotton";

/** The fur pressed nowhere, standing out all the way. */
const UNPRESSED: readonly Press[] = [];

/**
 * Returns a look's fur in a palette, at a charge, its tufts leaning some
 * degrees as it sways, and standing out as far as a trim: from 1, all the
 * way, to 0, pulled in to the body, its whole edge pressed as far.
 */
export function furArt(
  look: Look,
  palette: ArtPalette,
  charge: number,
  sway: number,
  trim: number,
): Art {
  return body(
    {
      cut: look.cut,
      charge,
      dye: palette.dyes[look.dye],
      pattern: look.pattern,
      second: palette.dyes[look.second ?? SECOND],
    },
    { sway, charge, pressed: trim < 1 ? [[-180, 180, trim]] : UNPRESSED },
  );
}

/**
 * Returns the fur a frame shows: a look's, at a charge, as the frame sways
 * and trims it, and where a new look soaks up it, that look's fur over it,
 * below the line it has soaked up to, that line level across the stage
 * however the frame lays the body and the fur.
 */
export function shownFurArt(
  look: Look,
  soak: MomentFrame["soak"],
  palette: ArtPalette,
  charge: number,
  frame: Readonly<Pick<MomentFrame, "body" | "fur" | "trim">>,
): Art {
  const { body: laid, fur, trim } = frame;
  const sway = fur.turn;
  const shown = furArt(look, palette, charge, sway, trim);
  if (soak === undefined) return shown;
  return [
    ...shown,
    group(furArt(soak.look, palette, charge, sway, trim), {
      clip: { d: soakClip(soak.fromY, laid, fur) },
    }),
  ];
}
