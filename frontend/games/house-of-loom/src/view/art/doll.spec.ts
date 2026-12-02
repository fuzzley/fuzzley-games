import { isRecord } from "@fz/core/json";
import { CUT_IDS } from "../../rules/catalog/cuts";
import { designCall, designExport } from "../../testing/design_files";
import { designPalette } from "../../testing/design_palette";
import { designMarks, portMarks } from "../../testing/design_svg";
import { type Press, RADIUS, body, furOf } from "./doll";

/** The design's doll, whose fur the port's is held to. */
const DOLL = "art/doll.mjs";

/** The design's dark palette, as the port takes it. */
const PALETTE = designPalette("dark");

/** The charges each cut is held at: the 4 levels, and places between two. */
const CHARGES = [0, 1, 2, 3, 0.4, 1.5, 2.25, 2.8];

/** The spans the hats press flat, the most and the least of the design's. */
const PRESSES: readonly Press[] = [
  [-42, 42, 0.3],
  [-58, 58, 0.75],
];

/** Returns the design's dye of an id in its dark palette, as its drawings take one. */
async function designDye(id: string): Promise<unknown> {
  const palettes = await designExport("art/palette.mjs", "PALETTES");
  const midnight = isRecord(palettes) ? palettes["midnight"] : undefined;
  const dyes = isRecord(midnight) ? midnight["dyes"] : undefined;
  return isRecord(dyes) ? dyes[id] : undefined;
}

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
          dye: await designDye("blue"),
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
          { ...coat, dye: await designDye("coral") },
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
          { ...coat, dye: await designDye("violet") },
          { pressed: [press] },
        ),
      );
    },
  );

  it("draws the charge the motion gives where it is between two, as the fur springs", () => {
    const coat = { cut: "round", charge: 1, dye: PALETTE.dyes.blue } as const;

    const springing = body(coat, { charge: 1.6 });

    expect(springing).toEqual(body({ ...coat, charge: 1.6 }));
  });
});
