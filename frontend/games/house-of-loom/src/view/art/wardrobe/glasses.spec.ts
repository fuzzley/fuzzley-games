import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { referencePalette } from "../../../testing/reference_palette";
import { canonicalDigest } from "../../../testing/digest";
import ART_MARKS from "../../../testing/fixtures/art_marks.json";
import { portMarks, thingMarks } from "../../../testing/svg_marks";
import { group, shape, starPath } from "../kit";
import { GLASSES_ART } from "./glasses";

/** Each pair of glasses, in each reference palette mode. */
const CASES = keysOf(GLASSES_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("GLASSES_ART", () => {
  it("draws each pair of glasses in pinned order", () => {
    expect(keysOf(GLASSES_ART)).toEqual([
      "roundSpecs",
      "shades",
      "starSpecs",
      "monocle",
      "goggles",
      "eyePatch",
      "visor",
    ]);
  });

  it.each(CASES)(
    "draws the %s in every dye on the %s palette matching its pinned marks",
    (id, mode) => {
      const palette = referencePalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(GLASSES_ART[id], palette.dyes[dye], palette),
      );

      expect(canonicalDigest(drawn)).toBe(ART_MARKS.wardrobe[id][mode]);
    },
  );

  it("fills the star glasses' frames by the even-odd rule, each star a ring about its lens, and strokes them", () => {
    const palette = referencePalette("dark");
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
