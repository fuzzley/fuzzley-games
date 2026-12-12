import { CUT_IDS } from "../../rules/catalog/cuts";
import { PATTERN_IDS } from "../../rules/catalog/patterns";
import { referencePalette } from "../../testing/reference_palette";
import { canonicalDigest } from "../../testing/digest";
import ART_MARKS from "../../testing/fixtures/art_marks.json";
import ART_VIEWS from "../../testing/fixtures/art_views.json";
import { portMarks } from "../../testing/svg_marks";
import { body } from "./doll";
import { type Press, RADIUS, furOf } from "./doll_cuts";

/** The reference dark palette. */
const PALETTE = referencePalette("dark");

/** The reference light palette, whose mid-tone dyes wear a rim. */
const LIGHT = referencePalette("light");

/** Each pair of dyes a pattern is held in in the light palette: the fur's rimmed, the second's rimmed, and both. */
const RIMMED = [
  ["gold", "blue"],
  ["blue", "lime"],
  ["gold", "lime"],
] as const;

/** The charges each cut is held at: the 4 levels, and places between two. */
const CHARGES: readonly number[] = [0, 1, 2, 3, 0.4, 1.5, 2.25, 2.8];

/** The spans the hats press flat, the most and the least. */
const PRESSES: readonly Press[] = [
  [-42, 42, 0.3],
  [-58, 58, 0.75],
];

/** Pinned furOf digests by cut and charge. */
const FUR_OF_DIGESTS: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = ART_VIEWS.furOf;

/** Pinned body mark digests by cut and charge. */
const CUT_DIGESTS: Readonly<Record<string, Readonly<Record<string, string>>>> =
  ART_MARKS.doll.cuts;

/** Pinned patterned body mark digests by pattern, cut, and charge. */
const PATTERN_DIGESTS: Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>
> = ART_MARKS.doll.patterns;

/** Pinned rimmed pattern body mark digests by pattern, dye pair, and cut. */
const RIMMED_DIGESTS: Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>
> = ART_MARKS.doll.rimmed;

describe("RADIUS", () => {
  it("is 100 units", () => {
    expect(RADIUS).toBe(100);
  });
});

describe("furOf", () => {
  it.each(
    CUT_IDS.flatMap((cut) => CHARGES.map((charge) => [cut, charge] as const)),
  )(
    "gives %s fur at a charge of %d matching its pinned geometry",
    (cut, charge) => {
      const fur = furOf(cut, charge);

      expect(canonicalDigest([fur])).toBe(
        FUR_OF_DIGESTS[cut]?.[String(charge)],
      );
    },
  );
});

describe("body", () => {
  it.each(
    CUT_IDS.flatMap((cut) => CHARGES.map((charge) => [cut, charge] as const)),
  )(
    "draws %s fur at a charge of %d matching its pinned marks",
    (cut, charge) => {
      const coat = { cut, charge, dye: PALETTE.dyes.blue };

      const drawn = body(coat);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        CUT_DIGESTS[cut]?.[String(charge)],
      );
    },
  );

  it.each(CUT_IDS.map((cut) => [cut]))(
    "draws %s fur leaning as it trails a move matching its pinned marks",
    (cut) => {
      const coat = { cut, charge: 2.5, dye: PALETTE.dyes.coral };

      const drawn = body(coat, { sway: -11 });

      expect(canonicalDigest(portMarks(drawn))).toBe(ART_MARKS.doll.sway[cut]);
    },
  );

  it.each(
    CUT_IDS.flatMap((cut) =>
      PRESSES.map((press, index) => [cut, press, index] as const),
    ),
  )(
    "draws %s fur pressed flat over %j matching its pinned marks",
    (cut, press, index) => {
      const coat = { cut, charge: 3, dye: PALETTE.dyes.violet };

      const drawn = body(coat, { pressed: [press] });

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.doll.pressed[cut][index],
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
    "draws %s on %s fur at a charge of %d matching its pinned marks",
    (pattern, cut, charge) => {
      const coat = { cut, charge, pattern };
      const dyes = { dye: PALETTE.dyes.pink, second: PALETTE.dyes.teal };

      const drawn = body({ ...coat, ...dyes });

      expect(canonicalDigest(portMarks(drawn))).toBe(
        PATTERN_DIGESTS[pattern]?.[cut]?.[String(charge)],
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
    "draws %s in %s and %s on %s fur on its pinned rims",
    (pattern, dye, second, cut) => {
      const coat = { cut, charge: 2, pattern };

      const drawn = body({
        ...coat,
        dye: LIGHT.dyes[dye],
        second: LIGHT.dyes[second],
      });

      expect(canonicalDigest(portMarks(drawn))).toBe(
        RIMMED_DIGESTS[pattern]?.[`${dye}/${second}`]?.[cut],
      );
    },
  );

  it("holds the patterns in the light palette on gold fur, which wears a rim, lime, which does too, and blue, which doesn't", () => {
    const rimmed = (["gold", "lime", "blue"] as const).map(
      (dye) => LIGHT.dyes[dye].rim !== undefined,
    );

    expect(rimmed).toEqual([true, true, false]);
  });

  it("draws a pattern given no second dye in the fur's own, matching its pinned marks", () => {
    const coat = { cut: "round", charge: 1, pattern: "stripes" } as const;

    const drawn = body({ ...coat, dye: LIGHT.dyes.gold });

    expect(canonicalDigest(portMarks(drawn))).toBe(ART_MARKS.doll.noSecond);
  });

  it("draws the charge the motion gives where it is between two, as the fur springs", () => {
    const coat = { cut: "round", charge: 1, dye: PALETTE.dyes.blue } as const;

    const springing = body(coat, { charge: 1.6 });

    expect(springing).toEqual(body({ ...coat, charge: 1.6 }));
  });
});
