import { cssHex } from "@fz/phaser/color";
import { DYE_IDS } from "../../rules/catalog/dyes";
import { plateBehind } from "../colors/deepen";
import { designCall } from "../../testing/design_files";
import { designPalette, paletteForDesign } from "../../testing/design_palette";
import { designMarks, portMarks } from "../../testing/design_svg";
import type { ArtPalette } from "./art_palette";
import { type ThingDrawing, type View, pictureOf } from "./drawing";
import { box } from "./kit";
import { PLATE, platedPicture, plateUnder } from "./plates";

/** The view the design's sheets draw a room thing alone in: 172 units across its half, about its middle. */
const SHEET_VIEW: View = [0, 0, 172];

/** A thing drawn as a square of its dye, in a room thing's view. */
const SQUARE: ThingDrawing = {
  view: [-134, 104, 70],
  draw: (dye) => box(-190, 48, 112, 112, 0, dye.main),
};

/** Every dye but Cotton white, none of them pale. */
const MID_TONES = DYE_IDS.filter((dye) => dye !== "cotton");

/** Returns the color of the plate the design's room.mjs shows a room thing alone on, in a dye, on its own palette of a mode. */
async function designPlate(
  dye: string,
  mode: "dark" | "light",
): Promise<unknown> {
  return designCall(
    "art/room.mjs",
    "plateOf",
    "tub",
    await paletteForDesign(mode),
    dye,
  );
}

describe("plateUnder", () => {
  it("lays a white thing on a plate a tone deeper in the light palette, as the design's sheets do", async () => {
    const palette = designPalette("light");

    const plate = plateUnder(SHEET_VIEW, palette.dyes.cotton.main, palette);

    expect(portMarks(plate)).toEqual(
      await designMarks(
        "art/kit.mjs",
        "box",
        -200,
        -200,
        400,
        400,
        44,
        await designPlate("cotton", "light"),
      ),
    );
  });

  it.each(MID_TONES)(
    "lays a %s thing on no plate of its own in the light palette, where the design's plate is the well",
    async (dye) => {
      const palette = designPalette("light");

      const plate = plateUnder(SHEET_VIEW, palette.dyes[dye].main, palette);

      expect(await designPlate(dye, "light")).toBe(cssHex(palette.well));
      expect(plate).toEqual([]);
    },
  );

  it.each(DYE_IDS)(
    "lays a %s thing on no plate of its own in the dark palette, where the design's plate is the well",
    async (dye) => {
      const palette = designPalette("dark");

      const plate = plateUnder(SHEET_VIEW, palette.dyes[dye].main, palette);

      expect(await designPlate(dye, "dark")).toBe(cssHex(palette.well));
      expect(plate).toEqual([]);
    },
  );

  it("reaches past a thing's view and rounds its corners by shares of its half, about its middle", () => {
    const palette = designPalette("light");
    const white = palette.dyes.cotton.main;

    const plate = plateUnder([-134, 104, 70], white, palette);

    expect(plate).toEqual(
      box(
        -134 - 70 * PLATE.reach,
        104 - 70 * PLATE.reach,
        140 * PLATE.reach,
        140 * PLATE.reach,
        70 * PLATE.corner,
        plateBehind(palette, white),
      ),
    );
  });
});

describe("platedPicture", () => {
  /** The light palette, in which a white thing's plate deepens. */
  const LIGHT: ArtPalette = designPalette("light");

  it("shows a white thing on its plate, the plate's box the picture's", () => {
    const thing = SQUARE;
    const white = LIGHT.dyes.cotton;

    const picture = platedPicture(thing, white, LIGHT);

    expect(picture).toEqual(
      pictureOf(
        [-134, 104, 70 * PLATE.reach],
        [
          ...plateUnder(thing.view, white.main, LIGHT),
          ...thing.draw(white, LIGHT),
        ],
      ),
    );
  });

  it("shows a thing's part behind the fuzzball under the rest of it, over its plate", () => {
    const thing: ThingDrawing = {
      ...SQUARE,
      behind: (dye) => box(-170, 68, 72, 72, 0, dye.dark),
    };
    const white = LIGHT.dyes.cotton;

    const picture = platedPicture(thing, white, LIGHT);

    expect(picture).toEqual(
      pictureOf(
        [-134, 104, 70 * PLATE.reach],
        [
          ...plateUnder(thing.view, white.main, LIGHT),
          ...box(-170, 68, 72, 72, 0, white.dark),
          ...thing.draw(white, LIGHT),
        ],
      ),
    );
  });

  it("shows a thing of a mid-tone in the same box, on no plate of its own", () => {
    const thing = SQUARE;
    const blue = LIGHT.dyes.blue;

    const picture = platedPicture(thing, blue, LIGHT);

    expect(picture).toEqual(
      pictureOf([-134, 104, 70 * PLATE.reach], thing.draw(blue, LIGHT)),
    );
  });
});
