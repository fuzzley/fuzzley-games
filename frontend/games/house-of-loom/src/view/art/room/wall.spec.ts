import { keysOf } from "@fz/core/records";
import { cssHex } from "@fz/phaser/color";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { referencePalette } from "../../../testing/reference_palette";
import { canonicalDigest } from "../../../testing/digest";
import ART_MARKS from "../../../testing/fixtures/art_marks.json";
import { portMarks, thingMarks } from "../../../testing/svg_marks";
import type { DyeInks } from "../art_palette";
import { HANGING_ART } from "./wall";

/** Each thing that hangs on the wall, in each reference palette mode. */
const CASES = keysOf(HANGING_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("HANGING_ART", () => {
  it.each(CASES)(
    "draws the %s in every dye on the %s palette matching its pinned marks",
    (id, mode) => {
      const palette = referencePalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(HANGING_ART[id], palette.dyes[dye], palette),
      );

      expect(canonicalDigest(drawn)).toBe(ART_MARKS.room[id][mode]);
    },
  );

  it("draws a Teal fuzzball in a Violet portrait, and a Violet one in any other", () => {
    const palette = referencePalette("dark");
    const { blue, teal, violet } = palette.dyes;
    const drawn = (dye: DyeInks): string =>
      portMarks(HANGING_ART.portrait.draw(dye, palette)).join("\n");

    const [inViolet, inBlue] = [drawn(violet), drawn(blue)];

    expect(inViolet).toContain(cssHex(teal.main));
    expect(inBlue).toContain(cssHex(violet.main));
    expect(inBlue).not.toContain(cssHex(teal.main));
  });
});
