import { referencePalette } from "../../testing/reference_palette";
import { canonicalDigest } from "../../testing/digest";
import ART_MARKS from "../../testing/fixtures/art_marks.json";
import { portMarks } from "../../testing/svg_marks";
import { SPARK_PLACES, sparkStrength, sparks } from "./sparks";

describe("sparks", () => {
  it.each([
    [1, 0, 0],
    [0.5, 0, 1],
    [0.04, 17, 2],
    [1, -42.5, 3],
  ] as const)(
    "draws the sparks at a strength of %d, turned %d°, matching their pinned marks",
    (strength, turn, index) => {
      const drawn = sparks(referencePalette("dark"), strength, turn);

      expect(canonicalDigest(portMarks(drawn))).toBe(ART_MARKS.sparks[index]);
    },
  );

  it("draws them whole and still where it is given no strength or turn", () => {
    const palette = referencePalette("dark");

    expect(sparks(palette)).toEqual(sparks(palette, 1, 0));
  });

  it.each([0, -0.5])("draws none at a strength of %d", (strength) => {
    expect(sparks(referencePalette("dark"), strength)).toEqual([]);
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
    "gives sparks about fur at a charge of %d a strength of %d",
    (charge, strength) => {
      expect(sparkStrength(charge)).toBeCloseTo(strength);
    },
  );
});

describe("SPARK_PLACES", () => {
  it("lists the point each spark is drawn about, halfway between its zigzag's ends", () => {
    const middles = sparks({ spark: 0 }).map((spark) => {
      const d = /"d":"([^"]+)"/.exec(JSON.stringify(spark))?.[1] ?? "";
      const numbers = (d.match(/-?[\d.]+/g) ?? []).map(Number);
      const [x0 = 0, y0 = 0] = numbers;
      const [y1 = 0, x1 = 0] = numbers.reverse();
      return [(x0 + x1) / 2, (y0 + y1) / 2];
    });

    expect(
      middles.map(([x = 0, y = 0], index) => {
        const [placeX = 0, placeY = 0] = SPARK_PLACES[index] ?? [];
        return Math.hypot(x - placeX, y - placeY) < 0.1;
      }),
    ).toEqual(SPARK_PLACES.map(() => true));
  });
});
