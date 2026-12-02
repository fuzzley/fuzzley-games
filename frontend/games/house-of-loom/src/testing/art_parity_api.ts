// What tools/art-parity.mjs holds to the design's own drawings, which it
// loads through Vite: each drawing the port makes, by the name of the
// design's file in docs/fuzz-dress-up/art/svg/ that draws it, in the
// design's dark palette, a thing worn in the dye the design's wardrobe
// gives it, or Liana in the dark mode's own colors, which are its, and in
// the box the design's file shows.

import { keysOf } from "@fz/core/records";
import { cssHex } from "@fz/phaser/color";
import { svgOf } from "@fz/phaser/shapes";
import { CUT_IDS } from "../rules/catalog/cuts";
import { type DyeId, isDyeId } from "../rules/catalog/dyes";
import type { ThingId } from "../rules/catalog/wardrobe";
import { type ThingDrawing, pictureOf } from "../view/art/drawing";
import { LIANA_PICTURES } from "../view/art/liana";
import { THING_ART } from "../view/art/things";
import { CLINGER_ART } from "../view/art/wardrobe/clingers";
import { FACE_ART } from "../view/art/wardrobe/face";
import { GLASSES_ART } from "../view/art/wardrobe/glasses";
import { HAT_ART } from "../view/art/wardrobe/hats";
import { NECK_ART } from "../view/art/wardrobe/neck";
import { SEAT_ART } from "../view/art/wardrobe/seats";
import { designText } from "./design_files";
import { designPalette } from "./design_palette";

/** Describes a drawing the port makes, by the name of the design's file that draws it, less its `.svg`. */
export interface PortDrawing {
  readonly name: string;
  /** The drawing written by `svgOf()`, in its own units, its picture the box the design's file shows. */
  readonly svg: string;
}

/** Holds what `tools/art-parity.mjs` holds to the design's drawings. */
export interface ArtParityApi {
  /** What the drawings are drawn on, the design's stage, in CSS hex. */
  readonly background: string;
  /** Every drawing the port makes that the design draws in a file, in the order the tool shows them. */
  readonly drawings: readonly PortDrawing[];
}

/** The design's dark palette, which its files are drawn in. */
const PALETTE = designPalette("dark");

/** Returns each cut's tile, as the design's file draws it: in the Blue dye. */
function cutDrawings(): readonly PortDrawing[] {
  return CUT_IDS.map((cut) => {
    const { view, draw } = THING_ART[`cut:${cut}`];
    return {
      name: `cut-${cut}`,
      svg: svgOf(pictureOf(view, draw(PALETTE.dyes.blue, PALETTE))),
    };
  });
}

/** Returns Liana's two pictures, as the design's files draw them: her whole, and her mark. */
function lianaDrawings(): readonly PortDrawing[] {
  const { whole, mark } = LIANA_PICTURES.dark;
  return [
    { name: "liana", svg: svgOf(whole) },
    { name: "liana-mark", svg: svgOf(mark) },
  ];
}

/** The design's wardrobe, whose records name the dye each thing comes in. */
const WARDROBE = designText("art/wardrobe.mjs");

/**
 * Returns the dye the design's wardrobe gives a thing, which its file is
 * drawn in.
 *
 * @throws {RangeError} Where the wardrobe gives the thing no dye.
 */
function designDyeOf(id: ThingId): DyeId {
  const dye = new RegExp(`id: "${id}",[^}]*?\\bdye: "(\\w+)"`).exec(
    WARDROBE,
  )?.[1];
  if (!isDyeId(dye)) {
    throw new RangeError(`art/wardrobe.mjs gives ${id} no dye.`);
  }
  return dye;
}

/** Returns each thing worn in a slot, as the design's file of it draws it, named by the slot: its part behind the fuzzball, then its part over it, in its own dye. */
function wornDrawings<K extends ThingId>(
  slot: string,
  art: Readonly<Record<K, ThingDrawing>>,
): readonly PortDrawing[] {
  return keysOf(art).map((id) => {
    const { view, draw, behind } = art[id];
    const dye = PALETTE.dyes[designDyeOf(id)];
    return {
      name: `${slot}-${id}`,
      svg: svgOf(
        pictureOf(view, [
          ...(behind?.(dye, PALETTE) ?? []),
          ...draw(dye, PALETTE),
        ]),
      ),
    };
  });
}

/** What `tools/art-parity.mjs` holds to the design's drawings: the port's, on the design's stage. */
export const ART_PARITY_API: ArtParityApi = {
  background: cssHex(PALETTE.well),
  drawings: [
    ...cutDrawings(),
    ...lianaDrawings(),
    ...wornDrawings("hat", HAT_ART),
    ...wornDrawings("glasses", GLASSES_ART),
    ...wornDrawings("neck", NECK_ART),
    ...wornDrawings("face", FACE_ART),
    ...wornDrawings("clinger", CLINGER_ART),
    ...wornDrawings("seat", SEAT_ART),
  ],
};
