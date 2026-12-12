import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { referencePalette } from "../../../testing/reference_palette";
import { canonicalDigest } from "../../../testing/digest";
import ART_MARKS from "../../../testing/fixtures/art_marks.json";
import { thingMarks } from "../../../testing/svg_marks";
import { NECK_ART } from "./neck";

/** Each thing worn at the neck, in each reference palette mode. */
const CASES = keysOf(NECK_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("NECK_ART", () => {
  it.each(CASES)(
    "draws the %s in every dye on the %s palette, over the fur and behind it, matching its pinned marks",
    (id, mode) => {
      const palette = referencePalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(NECK_ART[id], palette.dyes[dye], palette),
      );

      expect(canonicalDigest(drawn)).toBe(ART_MARKS.wardrobe[id][mode]);
    },
  );

  it("draws a part behind the fur for the cape alone, its cloth", () => {
    expect(keysOf(NECK_ART).filter((id) => "behind" in NECK_ART[id])).toEqual([
      "cape",
    ]);
  });
});
