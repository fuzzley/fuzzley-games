import { designPart } from "../../testing/design_files";
import { ART_COLORS, FELTS } from "./art_palette";

/** Returns the part of a palette of the design's that lists its felts. */
function feltsOf(palette: string): string {
  const from = palette.indexOf("  felt: {");
  return palette.slice(from, palette.indexOf("  },", from));
}

describe("ART_COLORS", () => {
  it("lists the colors of the design's palette, from its page to its spark, in its order", () => {
    const palette = designPart(
      "art/palette.mjs",
      " * @typedef {object} Palette",
      " */",
    );

    expect(ART_COLORS).toEqual(
      [...palette.matchAll(/@property \{string\} (\w+)/g)]
        .map(([, color]) => color)
        .filter((color) => color !== "id" && color !== "name"),
    );
  });
});

describe("FELTS", () => {
  it.each([
    ["dark", "const MIDNIGHT"],
    ["light", "const FELT"],
  ])(
    "lists the felts of the design's %s palette, in its order",
    (_, palette) => {
      const felts = designPart("art/palette.mjs", palette, "};");

      expect(FELTS).toEqual(
        [...feltsOf(felts).matchAll(/^ {4}(\w+): "#/gm)].map(
          ([, felt]) => felt,
        ),
      );
    },
  );
});
