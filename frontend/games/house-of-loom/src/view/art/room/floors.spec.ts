import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import {
  designPalette,
  furForDesign,
  paletteForDesign,
} from "../../../testing/design_palette";
import {
  designMarks,
  designThingMarks,
  portMarks,
  thingMarks,
} from "../../../testing/design_svg";
import { surfaceBehind } from "../../colors/deepen";
import { FLOOR_ART } from "./floors";

/** Each floor, in each of the design's palettes. */
const CASES = keysOf(FLOOR_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("FLOOR_ART", () => {
  it.each(CASES)(
    "draws the %s floor in every dye on the %s palette as the design does",
    async (id, mode) => {
      const palette = designPalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(FLOOR_ART[id], palette.dyes[dye], palette),
      );

      expect(drawn).toEqual(
        await Promise.all(
          DYE_IDS.map((dye) => designThingMarks(id, dye, mode)),
        ),
      );
    },
  );

  it.each(keysOf(FLOOR_ART))(
    "draws the %s floor in every dye behind white fur on the light palette, a tone deeper where the white would not stand out, as the design's room does",
    async (id) => {
      const palette = designPalette("light");
      const white = palette.dyes.cotton.main;
      const [design, fur] = [
        await paletteForDesign("light"),
        await furForDesign("cotton", "light"),
      ];

      const drawn = DYE_IDS.map((dye) =>
        portMarks(
          FLOOR_ART[id].draw(
            surfaceBehind(palette.dyes[dye], "floor", palette, [white]),
            palette,
          ),
        ),
      );

      expect(drawn).toEqual(
        await Promise.all(
          DYE_IDS.map((dye) =>
            designMarks(
              "art/room.mjs",
              "roomSvg",
              { floor: { id, dye } },
              design,
              {},
              fur,
            ),
          ),
        ),
      );
    },
  );
});
