import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { referencePalette } from "../../../testing/reference_palette";
import { canonicalDigest } from "../../../testing/digest";
import ART_MARKS from "../../../testing/fixtures/art_marks.json";
import { thingMarks } from "../../../testing/svg_marks";
import { CORNER_ART } from "./corner";

/** Each corner piece, in each reference palette mode. */
const CASES = keysOf(CORNER_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("CORNER_ART", () => {
  it.each(CASES)(
    "draws the %s in every dye on the %s palette matching its pinned marks",
    (id, mode) => {
      const palette = referencePalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(CORNER_ART[id], palette.dyes[dye], palette),
      );

      expect(canonicalDigest(drawn)).toBe(ART_MARKS.room[id][mode]);
    },
  );
});
