import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { designPalette } from "../../../testing/design_palette";
import { designThingMarks, thingMarks } from "../../../testing/design_svg";
import { NECK_ART } from "./neck";

/** Each thing worn at the neck, in each of the design's palettes. */
const CASES = keysOf(NECK_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("NECK_ART", () => {
  it.each(CASES)(
    "draws the %s in every dye on the %s palette, over the fur and behind it, as the design does",
    async (id, mode) => {
      const palette = designPalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(NECK_ART[id], palette.dyes[dye], palette),
      );

      expect(drawn).toEqual(
        await Promise.all(
          DYE_IDS.map((dye) => designThingMarks(id, dye, mode)),
        ),
      );
    },
  );

  it("draws a part behind the fur for the cape alone, its cloth", () => {
    expect(keysOf(NECK_ART).filter((id) => "behind" in NECK_ART[id])).toEqual([
      "cape",
    ]);
  });
});
