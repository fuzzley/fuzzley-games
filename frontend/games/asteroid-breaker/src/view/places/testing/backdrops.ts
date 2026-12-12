import { FIELD_ROLES } from "../../../app/board/field_roles";
import { PALETTES } from "../../../testing/roles";
import { beltPalette } from "../../colors/palette";
import { placeColors } from "../colors";
import type { Mark } from "../marks";
import type { PlaceFrame } from "../paint_backdrop";
import { type Backdrop, backdropOf } from "../places";

/** What a dark palette's places are mixed from: Casino night's. */
export const DARK = placeColors(
  beltPalette(PALETTES.rolesIn("casino", FIELD_ROLES), "dark"),
);

/** A laptop's field, wider than it is tall. */
export const WIDE = { width: 72, height: 40 };

/** The wide field at 10 device pixels a unit, 1 to a CSS pixel. */
export const FRAME: PlaceFrame = {
  unit: 10,
  pixelRatio: 1,
  width: 720,
  height: 400,
};

/** Returns a place laid out on the wide field from seed 7. */
export function laid(
  place: Backdrop["place"],
  constellation = false,
): Backdrop {
  return backdropOf({
    place,
    torus: WIDE,
    seed: 7,
    constellation: constellation ? { x: 0.5, y: 0.5 } : null,
  });
}

/** Returns a place of nothing but some marks of its landmark and some stars, on the wide field. */
export function bare(
  landmark: readonly Mark[],
  stars: Partial<Backdrop["stars"]> = {},
): Backdrop {
  return {
    place: "storm",
    width: WIDE.width,
    height: WIDE.height,
    stars: { far: [], mid: [], bright: [], ...stars },
    wash: [],
    landmark,
    air: [],
    vignette: { depth: 7.2, tint: "crystal", strength: 0.6 },
    starTint: "volatile",
  };
}
