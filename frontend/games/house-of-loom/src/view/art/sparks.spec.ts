import { designPalette, paletteForDesign } from "../../testing/design_palette";
import { designMarks, portMarks } from "../../testing/design_svg";
import { sparkStrength, sparks } from "./sparks";

describe("sparks", () => {
  it.each([
    [1, 0],
    [0.5, 0],
    [0.04, 17],
    [1, -42.5],
  ])(
    "draws the sparks at a strength of %d, turned %d°, as the design does",
    async (strength, turn) => {
      const drawn = sparks(designPalette("dark"), strength, turn);

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          "art/doll.mjs",
          "sparks",
          await paletteForDesign("dark"),
          strength,
          turn,
        ),
      );
    },
  );

  it("draws them whole and still where it is given no strength or turn", () => {
    const palette = designPalette("dark");

    expect(sparks(palette)).toEqual(sparks(palette, 1, 0));
  });

  it.each([0, -0.5])("draws none at a strength of %d", (strength) => {
    expect(sparks(designPalette("dark"), strength)).toEqual([]);
  });
});

describe("sparkStrength", () => {
  it.each([
    [0, 0],
    [2, 0],
    [2.4, 0],
    [2.7, 0.5],
    [3, 1],
    [3.6, 1],
  ])(
    "gives sparks about fur at a charge of %d a strength of %d, as the design's dollSvg() does",
    (charge, strength) => {
      expect(sparkStrength(charge)).toBeCloseTo(strength);
    },
  );
});
