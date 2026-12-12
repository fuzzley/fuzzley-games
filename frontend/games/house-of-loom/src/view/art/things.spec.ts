import { keysOf } from "@fz/core/records";
import { BACKDROP_IDS } from "../../rules/catalog/backdrops";
import { CUT_IDS } from "../../rules/catalog/cuts";
import { THING_IDS } from "../../rules/catalog/wardrobe";
import { referencePalette } from "../../testing/reference_palette";
import { canonicalDigest } from "../../testing/digest";
import ART_MARKS from "../../testing/fixtures/art_marks.json";
import ART_VIEWS from "../../testing/fixtures/art_views.json";
import { portMarks } from "../../testing/svg_marks";
import { THING_ART } from "./things";

describe("THING_ART", () => {
  it("draws each thing worn, in the catalog's order, then each cut and each backdrop", () => {
    expect(keysOf(THING_ART)).toEqual([
      ...THING_IDS,
      ...CUT_IDS.map((id) => `cut:${id}`),
      ...BACKDROP_IDS.map((id) => `backdrop:${id}`),
    ]);
  });

  it.each(CUT_IDS)(
    "draws the %s cut's tile in Blue matching its pinned marks",
    (cut) => {
      const palette = referencePalette("dark");

      const drawn = THING_ART[`cut:${cut}`].draw(palette.dyes.blue, palette);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.things.cuts[cut],
      );
    },
  );

  it("draws a cut's tile in the dye it is given, Gold in the light palette, rimmed, matching its pinned marks", () => {
    const palette = referencePalette("light");

    const drawn = THING_ART["cut:bunches"].draw(palette.dyes.gold, palette);

    expect(canonicalDigest(portMarks(drawn))).toBe(
      ART_MARKS.things.bunchesGoldLight,
    );
  });

  it.each(keysOf(THING_ART))("draws %s in its pinned view", (id) => {
    expect(THING_ART[id].view).toEqual(
      ART_VIEWS.thingViews[id].map((number): unknown =>
        expect.closeTo(number, 2),
      ),
    );
  });
});
