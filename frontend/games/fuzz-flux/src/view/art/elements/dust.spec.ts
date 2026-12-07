import { recordOf } from "@fz/core/records";
import { type DrawCommand, extentOf, shifted } from "@fz/phaser/shapes";
import { frameNamed } from "@fz/phaser/testing/pure";
import { KIND_IDS, type KindId } from "../../../rules/catalog/kinds";
import { ART_PALETTE, ART_SCALE } from "../../../testing/art_frames";
import { type Grid, coverageOf } from "../../../testing/coverage";
import { bodyInksOf, bodyOf } from "../piece/bodies";
import { SQUARE, inPixels } from "../design_square";
import { type Dusty, FRAMES } from "../frame_names";
import { wellFrame } from "../well";
import { dustFrames, edgeSpecksOf } from "./dust";

/** The dust in the specs' palette, at their scale. */
const DUST = dustFrames(ART_PALETTE, ART_SCALE);

/** The square's well, which dust covers. */
const WELL = wellFrame(ART_PALETTE, ART_SCALE);

/** A grid of points over a square's frame, two to a device pixel. */
const OVER_A_SQUARE: Grid = {
  from: { x: 0, y: 0 },
  step: 0.5,
  across: 2 * WELL.width + 1,
  down: 2 * WELL.height + 1,
};

/** Returns dust's shapes at a count of layers. */
function dustAt(layers: Dusty): readonly DrawCommand[] {
  return frameNamed(DUST, FRAMES.dust(layers)).commands;
}

/** Returns dust's specks at a count of layers. */
function specksAt(layers: Dusty): readonly DrawCommand[] {
  return dustAt(layers).filter(({ color }) => color === ART_PALETTE.specks);
}

/** Returns the radii of some of dust's specks. */
function radiiOf(specks: readonly DrawCommand[]): readonly number[] {
  return specks.map((speck) => extentOf(speck).width / 2);
}

/** Returns what a plain fuzzball of a kind at rest covers of its square, in dust's frame, whose middle is the square's. */
function coveredBy(kind: KindId): Uint8Array {
  const middle = { x: WELL.width / 2, y: WELL.height / 2 };
  const inks = bodyInksOf(ART_PALETTE, kind);
  const body = inPixels(bodyOf(kind, "plain", "rest", inks, 0), ART_SCALE);
  return coverageOf(
    body.map((command) => shifted(command, middle)),
    OVER_A_SQUARE,
  );
}

/** Returns how many of some specks lie wholly clear of what a fuzzball covers. */
function clearOf(specks: readonly DrawCommand[], covered: Uint8Array): number {
  return specks.filter((speck) =>
    coverageOf([speck], OVER_A_SQUARE).every(
      (inSpeck, i) => inSpeck === 0 || covered[i] === 0,
    ),
  ).length;
}

describe("dustFrames", () => {
  it("draws dust at 1 layer, then at 2", () => {
    expect(DUST.map(({ name }) => name)).toEqual([
      FRAMES.dust(1),
      FRAMES.dust(2),
    ]);
  });

  it.each([1, 2] as const)(
    "covers the square's well with a well of its own in the color of dust at %i layers, its specks over it",
    (layers) => {
      const [well, ...specks] = dustAt(layers);

      expect({
        well,
        specks: new Set(specks.map(({ color }) => color)),
      }).toEqual({
        well: { ...WELL.commands[0], color: ART_PALETTE.dust[layers] },
        specks: new Set([ART_PALETTE.specks]),
      });
    },
  );

  it("specks dust 13 times, each speck's radius 2.2 to 4.2 of the design's units, and thick dust 23 times, some larger, up to 5.4", () => {
    const dust = radiiOf(specksAt(1));
    const thickDust = radiiOf(specksAt(2));

    expect({
      dust: dust.length,
      thickDust: thickDust.length,
      dustWithin: Math.min(...dust) >= 2.2 && Math.max(...dust) <= 4.2,
      thickDustLarger:
        Math.max(...thickDust) > 4.2 && Math.max(...thickDust) <= 5.4,
    }).toEqual({
      dust: 13,
      thickDust: 23,
      dustWithin: true,
      thickDustLarger: true,
    });
  });

  it.each([
    [1, { blue: 6, red: 6, amber: 6, green: 6, violet: 6, pink: 3 }],
    [2, { blue: 14, red: 12, amber: 14, green: 15, violet: 13, pink: 8 }],
  ] as const)(
    "shows so many of dust's specks at %i layers whole round a plain fuzzball of each kind at rest, past every coat, pink's ears crossing some",
    (layers, shown) => {
      const specks = specksAt(layers);

      expect(
        recordOf(KIND_IDS, (kind) => clearOf(specks, coveredBy(kind))),
      ).toEqual(shown);
    },
  );

  it.each([1, 2] as const)(
    "keeps every speck of dust at %i layers inside its well",
    (layers) => {
      const well = coverageOf(WELL.commands, OVER_A_SQUARE);
      const specks = coverageOf(specksAt(layers), OVER_A_SQUARE);

      expect(
        specks.filter((covered, i) => covered === 1 && well[i] === 0).length,
      ).toBe(0);
    },
  );
});

describe("edgeSpecksOf", () => {
  it("throws where a speck finds no room past the distance it keeps clear", () => {
    expect(() =>
      edgeSpecksOf({ count: 1, larger: 0, seed: 1 }, SQUARE, 0),
    ).toThrow(
      new RangeError("A speck round dust's edge found no room in 1000 draws."),
    );
  });
});
