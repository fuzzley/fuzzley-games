import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { designPalette } from "../../../testing/design_palette";
import { designThingMarks, thingMarks } from "../../../testing/design_svg";
import { SEAT_ART } from "./seats";

/** Each seat, in each of the design's palettes. */
const CASES = keysOf(SEAT_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("SEAT_ART", () => {
  it.each(CASES)(
    "draws the %s in every dye on the %s palette, behind the fuzzball and in front of it, as the design does",
    async (id, mode) => {
      const palette = designPalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(SEAT_ART[id], palette.dyes[dye], palette),
      );

      expect(drawn).toEqual(
        await Promise.all(
          DYE_IDS.map((dye) => designThingMarks(id, dye, mode)),
        ),
      );
    },
  );

  it("draws a part in front of the fuzzball only for the seats that hold it inside them", () => {
    const palette = designPalette("dark");

    const holding = keysOf(SEAT_ART).filter(
      (id) => SEAT_ART[id].draw(palette.dyes.blue, palette).length > 0,
    );

    expect(holding).toEqual(["cloud", "flowerpot", "swimRing", "cauldron"]);
  });

  it("draws a part behind the fuzzball for every seat but the flowerpot, which is all in front", () => {
    expect(
      keysOf(SEAT_ART).filter((id) => !("behind" in SEAT_ART[id])),
    ).toEqual(["flowerpot"]);
  });
});
