import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { designPalette } from "../../../testing/design_palette";
import { designThingMarks, thingMarks } from "../../../testing/design_svg";
import { ABOVE_ART } from "./above";

/** Each thing that hangs from the ceiling, in each of the design's palettes. */
const CASES = keysOf(ABOVE_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("ABOVE_ART", () => {
  it.each(CASES)(
    "draws the %s in every dye on the %s palette as the design does",
    async (id, mode) => {
      const palette = designPalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(ABOVE_ART[id], palette.dyes[dye], palette),
      );

      expect(drawn).toEqual(
        await Promise.all(
          DYE_IDS.map((dye) => designThingMarks(id, dye, mode)),
        ),
      );
    },
  );
});
