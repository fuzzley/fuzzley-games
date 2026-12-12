import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { referencePalette } from "../../../testing/reference_palette";
import { canonicalDigest } from "../../../testing/digest";
import ART_MARKS from "../../../testing/fixtures/art_marks.json";
import { portMarks, thingMarks } from "../../../testing/svg_marks";
import { stroke } from "../kit";
import { FACE_ART } from "./face";

/** Each thing worn on the face, in each reference palette mode. */
const CASES = keysOf(FACE_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("FACE_ART", () => {
  it("draws each thing worn on the face in pinned order", () => {
    expect(keysOf(FACE_ART)).toEqual([
      "cheeks",
      "freckles",
      "lashes",
      "mustache",
      "starPaint",
      "fangs",
      "brows",
    ]);
  });

  it.each(CASES)(
    "draws the %s in every dye on the %s palette matching its pinned marks",
    (id, mode) => {
      const palette = referencePalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(FACE_ART[id], palette.dyes[dye], palette),
      );

      expect(canonicalDigest(drawn)).toBe(ART_MARKS.wardrobe[id][mode]);
    },
  );

  it("draws the lashes in their dye's dark shade, not the eyes' color", () => {
    const palette = referencePalette("dark");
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
