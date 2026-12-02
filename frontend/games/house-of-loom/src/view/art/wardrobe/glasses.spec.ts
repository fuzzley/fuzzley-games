import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { designPart, idsIn } from "../../../testing/design_files";
import { designPalette } from "../../../testing/design_palette";
import {
  designThingMarks,
  portMarks,
  thingMarks,
} from "../../../testing/design_svg";
import { group, shape, starPath } from "../kit";
import { GLASSES_ART } from "./glasses";

/** Each pair of glasses, in each of the design's palettes. */
const CASES = keysOf(GLASSES_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("GLASSES_ART", () => {
  it("draws each pair of glasses the design's wardrobe lists, in its order", () => {
    expect(keysOf(GLASSES_ART)).toEqual(
      idsIn(designPart("art/wardrobe.mjs", "const GLASSES", "];")),
    );
  });

  it.each(CASES)(
    "draws the %s in every dye on the %s palette as the design does",
    async (id, mode) => {
      const palette = designPalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(GLASSES_ART[id], palette.dyes[dye], palette),
      );

      expect(drawn).toEqual(
        await Promise.all(
          DYE_IDS.map((dye) => designThingMarks(id, dye, mode)),
        ),
      );
    },
  );

  it("fills the star glasses' frames by the even-odd rule, each star a ring about its lens, and strokes them", () => {
    const palette = designPalette("dark");
    const { main } = palette.dyes.gold;

    const { over } = thingMarks(
      GLASSES_ART.starSpecs,
      palette.dyes.gold,
      palette,
    );

    expect(over).toEqual(
      expect.arrayContaining([
        ...portMarks(
          group(
            "translate(0 -6) scale(1.12) translate(0 6)",
            shape(
              `${starPath(-27, -5, 36, 0)} ${starPath(-27, -5, 19, 0)} ${starPath(27, -5, 36, 0)} ${starPath(27, -5, 19, 0)}`,
              main,
              { rule: "evenodd", stroke: { color: main, width: 3 } },
            ),
          ),
        ),
      ]),
    );
  });
});
