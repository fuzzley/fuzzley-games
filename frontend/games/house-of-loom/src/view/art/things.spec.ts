import { keysOf } from "@fz/core/records";
import { BACKDROP_IDS } from "../../rules/catalog/backdrops";
import { CUT_IDS } from "../../rules/catalog/cuts";
import { THING_IDS } from "../../rules/catalog/wardrobe";
import {
  designFiles,
  designText,
  designView,
} from "../../testing/design_files";
import {
  designPalette,
  dyeForDesign,
  paletteForDesign,
} from "../../testing/design_palette";
import { designMarks, marksOf, portMarks } from "../../testing/design_svg";
import { isStandIn } from "./drawing";
import { STAND_INS, THING_ART, type ThingArtId } from "./things";

/** The design's drawings, each written as an SVG file in art/svg/. */
const SVGS = designFiles("art/svg");

/** The prefixes of the design's files of things worn, its slots' ids. */
const WORN = ["hat-", "glasses-", "neck-", "face-", "clinger-", "seat-"];

/** Returns the view the design draws a thing of the wardrobe in, from its SVG file. */
function designViewOf(id: ThingArtId): readonly number[] {
  const [kind, name] = id.includes(":") ? id.split(":") : ["", id];
  const prefixes = kind === "" ? WORN : [`${kind}-`];
  const file = SVGS.find((each) =>
    prefixes.some((prefix) => each === `${prefix}${name}.svg`),
  );
  return designView(`art/svg/${file ?? `<no file for ${id}>`}`);
}

describe("THING_ART", () => {
  it("draws each thing worn, in the catalog's order, then each cut and each backdrop", () => {
    expect(keysOf(THING_ART)).toEqual([
      ...THING_IDS,
      ...CUT_IDS.map((id) => `cut:${id}`),
      ...BACKDROP_IDS.map((id) => `backdrop:${id}`),
    ]);
  });

  it.each(CUT_IDS)(
    "draws the %s cut's tile as the design's file of it does, in Blue",
    (cut) => {
      const palette = designPalette("dark");

      const drawn = THING_ART[`cut:${cut}`].draw(palette.dyes.blue, palette);

      expect(portMarks(drawn)).toEqual(
        marksOf(designText(`art/svg/cut-${cut}.svg`)),
      );
    },
  );

  it("draws a cut's tile in the dye it is given, Gold in the light palette, rimmed, as the design's doll does", async () => {
    const palette = designPalette("light");

    const drawn = THING_ART["cut:bunches"].draw(palette.dyes.gold, palette);

    expect(portMarks(drawn)).toEqual([
      ...(await designMarks("art/doll.mjs", "body", {
        cut: "bunches",
        charge: 1,
        dye: await dyeForDesign("gold", "light"),
      })),
      ...(await designMarks(
        "art/doll.mjs",
        "eyes",
        "rest",
        await paletteForDesign("light"),
      )),
    ]);
  });

  it.each(keysOf(THING_ART))("draws %s in the view the design does", (id) => {
    expect(THING_ART[id].view).toEqual(
      designViewOf(id).map((number): unknown => expect.closeTo(number, 2)),
    );
  });
});

describe("STAND_INS", () => {
  it("lists every drawing of the wardrobe's that is a stand-in", () => {
    expect(STAND_INS.filter((id) => !id.startsWith("room:"))).toEqual(
      keysOf(THING_ART).filter((id) => isStandIn(THING_ART[id])),
    );
  });
});
