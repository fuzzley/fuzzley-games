import { CUT_IDS } from "../../rules/catalog/cuts";
import { PATTERN_IDS } from "../../rules/catalog/patterns";
import { designCall, designExport } from "../../testing/design_files";
import { designPalette, dyeForDesign } from "../../testing/design_palette";
import { designMarks, portMarks } from "../../testing/design_svg";
import { type Press, RADIUS, body, furOf } from "./doll";

/** The design's doll, whose fur the port's is held to. */
const DOLL = "art/doll.mjs";

/** The design's dark palette, as the port takes it. */
const PALETTE = designPalette("dark");

/** The design's light palette, as the port takes it, whose mid-tone dyes wear a rim. */
const LIGHT = designPalette("light");

/** Each pair of dyes a pattern is held in in the light palette: the fur's rimmed, the second's rimmed, and both. */
const RIMMED = [
  ["gold", "blue"],
  ["blue", "lime"],
  ["gold", "lime"],
] as const;

/** The charges each cut is held at: the 4 levels, and places between two. */
const CHARGES: readonly number[] = [0, 1, 2, 3, 0.4, 1.5, 2.25, 2.8];

/** The spans the hats press flat, the most and the least of the design's. */
const PRESSES: readonly Press[] = [
  [-42, 42, 0.3],
  [-58, 58, 0.75],
];

describe("RADIUS", () => {
  it("is the design's", async () => {
    expect(RADIUS).toBe(await designExport(DOLL, "RADIUS"));
  });
});

describe("furOf", () => {
  it.each(
    CUT_IDS.flatMap((cut) => CHARGES.map((charge) => [cut, charge] as const)),
  )(
    "gives %s fur at a charge of %d as the design does",
    async (cut, charge) => {
      const fur = furOf(cut, charge);

      expect(fur).toEqual(await designCall(DOLL, "furOf", cut, charge));
    },
  );
});

describe("body", () => {
  it.each(
    CUT_IDS.flatMap((cut) => CHARGES.map((charge) => [cut, charge] as const)),
  )(
    "draws %s fur at a charge of %d as the design does",
    async (cut, charge) => {
      const coat = { cut, charge, dye: PALETTE.dyes.blue };

      const drawn = body(coat);

      expect(portMarks(drawn)).toEqual(
        await designMarks(DOLL, "body", {
          ...coat,
          dye: await dyeForDesign("blue", "dark"),
        }),
      );
    },
  );

  it.each(CUT_IDS.map((cut) => [cut]))(
    "draws %s fur leaning as it trails a move, as the design does",
    async (cut) => {
      const coat = { cut, charge: 2.5, dye: PALETTE.dyes.coral };

      const drawn = body(coat, { sway: -11 });

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          DOLL,
          "body",
          { ...coat, dye: await dyeForDesign("coral", "dark") },
          { sway: -11 },
        ),
      );
    },
  );

  it.each(
    CUT_IDS.flatMap((cut) => PRESSES.map((press) => [cut, press] as const)),
  )(
    "draws %s fur pressed flat over %j as the design does",
    async (cut, press) => {
      const coat = { cut, charge: 3, dye: PALETTE.dyes.violet };

      const drawn = body(coat, { pressed: [press] });

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          DOLL,
          "body",
          { ...coat, dye: await dyeForDesign("violet", "dark") },
          { pressed: [press] },
        ),
      );
    },
  );

  it.each(
    PATTERN_IDS.flatMap((pattern) =>
      CUT_IDS.flatMap((cut) =>
        [1, 2.6].map((charge) => [pattern, cut, charge] as const),
      ),
    ),
  )(
    "draws %s on %s fur at a charge of %d as the design does",
    async (pattern, cut, charge) => {
      const coat = { cut, charge, pattern };
      const dyes = { dye: PALETTE.dyes.pink, second: PALETTE.dyes.teal };

      const drawn = body({ ...coat, ...dyes });

      expect(portMarks(drawn)).toEqual(
        await designMarks(DOLL, "body", {
          ...coat,
          dye: await dyeForDesign("pink", "dark"),
          second: await dyeForDesign("teal", "dark"),
        }),
      );
    },
  );

  it.each(
    PATTERN_IDS.flatMap((pattern) =>
      RIMMED.flatMap(([dye, second]) =>
        CUT_IDS.map((cut) => [pattern, dye, second, cut] as const),
      ),
    ),
  )(
    "draws %s in %s and %s on %s fur on the rims the design does",
    async (pattern, dye, second, cut) => {
      const coat = { cut, charge: 2, pattern };

      const drawn = body({
        ...coat,
        dye: LIGHT.dyes[dye],
        second: LIGHT.dyes[second],
      });

      expect(portMarks(drawn)).toEqual(
        await designMarks(DOLL, "body", {
          ...coat,
          dye: await dyeForDesign(dye, "light"),
          second: await dyeForDesign(second, "light"),
        }),
      );
    },
  );

  it("holds the patterns in the light palette on gold fur, which wears a rim, lime, which does too, and blue, which doesn't", () => {
    const rimmed = (["gold", "lime", "blue"] as const).map(
      (dye) => LIGHT.dyes[dye].rim !== undefined,
    );

    expect(rimmed).toEqual([true, true, false]);
  });

  it("draws a pattern given no second dye in the fur's own", async () => {
    const coat = { cut: "round", charge: 1, pattern: "stripes" } as const;

    const drawn = body({ ...coat, dye: LIGHT.dyes.gold });

    expect(portMarks(drawn)).toEqual(
      await designMarks(DOLL, "body", {
        ...coat,
        dye: await dyeForDesign("gold", "light"),
      }),
    );
  });

  it("draws the charge the motion gives where it is between two, as the fur springs", () => {
    const coat = { cut: "round", charge: 1, dye: PALETTE.dyes.blue } as const;

    const springing = body(coat, { charge: 1.6 });

    expect(springing).toEqual(body({ ...coat, charge: 1.6 }));
  });
});
