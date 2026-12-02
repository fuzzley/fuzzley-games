// What tools/art-parity.mjs holds to the design's own drawings, which it
// loads through Vite: each drawing the port makes, by the name of the
// design's file in docs/fuzz-dress-up/art/svg/ that draws it, in the
// design's dark palette and in the box the design's file shows.

import { cssHex } from "@fz/phaser/color";
import {
  type PaintCommand,
  type Painting,
  group,
  svgOf,
} from "@fz/phaser/shapes";
import { CUT_IDS } from "../rules/catalog/cuts";
import type { View } from "../view/art/drawing";
import { THING_ART } from "../view/art/things";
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

/** Returns a drawing in its units as a picture of the box a view gives, the view's middle at the picture's. */
export function pictureOf(
  view: View,
  commands: readonly PaintCommand[],
): Painting {
  const [x, y, half] = view;
  return {
    width: half * 2,
    height: half * 2,
    commands: [
      group(commands, {
        transform: `translate(${String(half - x)} ${String(half - y)})`,
      }),
    ],
  };
}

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

/** What `tools/art-parity.mjs` holds to the design's drawings: the port's, on the design's stage. */
export const ART_PARITY_API: ArtParityApi = {
  background: cssHex(PALETTE.well),
  drawings: cutDrawings(),
};
