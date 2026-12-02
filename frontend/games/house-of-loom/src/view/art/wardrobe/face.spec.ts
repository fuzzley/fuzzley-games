import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { designPart, idsIn } from "../../../testing/design_files";
import { designPalette } from "../../../testing/design_palette";
import {
  designThingMarks,
  portMarks,
  thingMarks,
} from "../../../testing/design_svg";
import { stroke } from "../kit";
import { FACE_ART } from "./face";

/** Each thing worn on the face, in each of the design's palettes. */
const CASES = keysOf(FACE_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("FACE_ART", () => {
  it("draws each thing the design's wardrobe wears on the face, in its order", () => {
    expect(keysOf(FACE_ART)).toEqual(
      idsIn(designPart("art/wardrobe.mjs", "const FACE", "];")),
    );
  });

  it.each(CASES)(
    "draws the %s in every dye on the %s palette as the design does",
    async (id, mode) => {
      const palette = designPalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(FACE_ART[id], palette.dyes[dye], palette),
      );

      expect(drawn).toEqual(
        await Promise.all(
          DYE_IDS.map((dye) => designThingMarks(id, dye, mode)),
        ),
      );
    },
  );

  it("draws the lashes in their dye's dark shade, not the eyes' color", () => {
    const palette = designPalette("dark");
    const dye = palette.dyes.teal;

    const lashes = thingMarks(FACE_ART.lashes, dye, palette);

    expect(lashes).toEqual({
      over: portMarks(
        stroke(
          "M-31,-21 L-40,-31 M-35,-12 L-46,-17 M-24,-24 L-28,-36 M31,-21 L40,-31 M35,-12 L46,-17 M24,-24 L28,-36",
          dye.dark,
          3.6,
        ),
      ),
      behind: [],
    });
  });
});
