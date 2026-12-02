// The fur as a frame shows it, as the design's dollSvg() draws it: the
// look's cut, dye and pattern, at the frame's charge, its tufts leaning as
// it sways, standing out as far as its trim, and pressed flat under a hat
// except while the frame stands it up; and a new dye or pattern soaking up
// it as stageSvg()'s wipe draws it.

import { group } from "@fz/phaser/shapes";
import type { ThingId } from "../../rules/catalog/wardrobe";
import type { Look } from "../../rules/look/look";
import type { ArtPalette } from "../art/art_palette";
import { type Press, body } from "../art/doll";
import type { Art } from "../art/kit";
import { HAT_ART, type HatDrawing } from "../art/wardrobe/hats";
import type { MomentFrame } from "../moment/moment";
import { soakClip } from "./poses";

/** The second dye a pattern takes where the look gives none, as dollSvg() dyes it. */
const SECOND = "cotton";

/** Each hat by its id, as a thing worn by its id may be one, for the fur it presses flat. */
const HATS: Readonly<Partial<Record<ThingId, HatDrawing>>> = HAT_ART;

/**
 * Returns the span of a look's fur pressed flat under its hat, as HAT_ART
 * gives it, or none where it wears no hat, its hat presses none, or the fur
 * there stands up, unpressed.
 */
export function hatPress(look: Look, unpressed: boolean): Press | undefined {
  return unpressed || look.hat === undefined
    ? undefined
    : HATS[look.hat.id]?.press;
}

/**
 * Returns the spans of a look's fur pressed flat: its whole edge as far as
 * a trim under 1 pulls it in, and the span under its hat, as
 * {@link hatPress} gives it.
 */
function pressesOf(
  look: Look,
  trim: number,
  unpressed: boolean,
): readonly Press[] {
  const hat = hatPress(look, unpressed);
  return [
    ...(trim < 1 ? [[-180, 180, trim] as const] : []),
    ...(hat === undefined ? [] : [hat]),
  ];
}

/**
 * Returns a look's fur in a palette, at a charge, its tufts leaning some
 * degrees as it sways, standing out as far as a trim: from 1, all the way,
 * to 0, pulled in to the body, its whole edge pressed as far; and pressed
 * flat under its hat, as the design's dollSvg() presses it, unless it
 * stands up there, unpressed, as a hat lands or anything lifts off.
 */
export function furArt(
  look: Look,
  palette: ArtPalette,
  charge: number,
  sway: number,
  trim: number,
  unpressed: boolean,
): Art {
  return body(
    {
      cut: look.cut,
      charge,
      dye: palette.dyes[look.dye],
      pattern: look.pattern,
      second: palette.dyes[look.second ?? SECOND],
    },
    { sway, charge, pressed: pressesOf(look, trim, unpressed) },
  );
}

/**
 * Returns the fur a frame shows: a look's, at a charge, as the frame sways
 * and trims it and presses it under a hat or stands it up there, and where
 * a new look soaks up it, that look's fur over it, below the line it has
 * soaked up to, that line level across the stage however the frame lays
 * the body and the fur.
 */
export function shownFurArt(
  look: Look,
  soak: MomentFrame["soak"],
  palette: ArtPalette,
  charge: number,
  frame: Readonly<Pick<MomentFrame, "body" | "fur" | "trim" | "unpressed">>,
): Art {
  const { body: laid, fur, trim, unpressed } = frame;
  const sway = fur.turn;
  const shown = furArt(look, palette, charge, sway, trim, unpressed);
  if (soak === undefined) return shown;
  return [
    ...shown,
    group(furArt(soak.look, palette, charge, sway, trim, unpressed), {
      clip: { d: soakClip(soak.fromY, laid, fur) },
    }),
  ];
}
