import { createRandom } from "@fz/core/random";
import { isOneOf, keysOf } from "@fz/core/records";
import type { Point } from "@fz/phaser/shapes";
import {
  ROCK_KIND_IDS,
  ROCK_SIZES,
  rockKind,
} from "../../../rules/catalog/rocks";
import type { RockKindId, RockSize } from "../../../rules/catalog/rocks";
// Pinned baseline geometry (`rocks`) and brief digests (`digests`) for rocks
// cut from seed 3, recorded to four decimal places. A point list is flat, x
// then y; a facing is x, y and z.
import KIT_GOLDEN from "./kit_rocks.golden.json";
import type { RockShape } from "./rock_shape";
import { cutOf, makeRock } from "./rock_shape";

/** The set pieces, each a boulder of its own, excluded from the standard rock pins below. */
const SET_PIECES = ["crumbling", "ironclad", "stormheart"] as const;

/** The kit's `seeded(3)`'s first five draws. */
const KIT_DRAWS = [
  0.7202267837710679, 0.03866216051392257, 0.4561921926215291,
  0.07492800964973867, 0.7630053898319602,
] as const;

/** Returns a rock kind id read from the golden JSON, throwing if unknown. */
function goldenKind(value: string): RockKindId {
  if (!isOneOf(value, ROCK_KIND_IDS)) {
    throw new Error(`Unknown golden rock kind: ${value}`);
  }
  return value;
}

/** Returns a rock size read from the golden JSON, throwing if unknown. */
function goldenSize(value: string): RockSize {
  if (!isOneOf(value, ROCK_SIZES)) {
    throw new Error(`Unknown golden rock size: ${value}`);
  }
  return value;
}

/** Returns a number to four places, as the kit's are copied, a zero below it unsigned. */
function fourPlaces(value: number): number {
  return Math.round(value * 1e4) / 1e4 + 0;
}

/** Returns points as a flat list to four places, as the kit's are copied. */
function flat(points: readonly Point[]): readonly number[] {
  return points.flatMap(({ x, y }) => [fourPlaces(x), fourPlaces(y)]);
}

/** Returns a rock as the kit's numbers are copied, without its kind. */
function copied(rock: RockShape): unknown {
  return {
    size: rock.size,
    outline: flat(rock.outline),
    rim: flat(rock.rim),
    facets: rock.facets.map(({ part, facing, points }) => ({
      part,
      facing: [facing.x, facing.y, facing.z].map(fourPlaces),
      points: flat(points),
    })),
    lines: rock.lines.map(({ tone, width, points }) => ({
      tone,
      width: fourPlaces(width),
      points: flat(points),
    })),
    dots: rock.dots.map(({ tone, r, at }) => ({
      tone,
      r: fourPlaces(r),
      at: flat([at]),
    })),
    glows: rock.glows.map(({ tone, r, strength, at }) => ({
      tone,
      r: fourPlaces(r),
      strength: fourPlaces(strength),
      at: flat([at]),
    })),
    aura: rock.aura.map(({ tone, width, points }) => ({
      tone,
      width: fourPlaces(width),
      points: flat(points),
    })),
  };
}

/** Returns the sum of numbers, in order. */
function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** Returns a rock in brief, as the kit's other cuts are copied. */
function brief(rock: RockShape): unknown {
  const corners = rock.facets.flatMap(({ points }) => points);
  const marks = [...rock.lines, ...rock.aura].flatMap(({ points }) => points);
  return {
    kind: rock.kind,
    size: rock.size,
    outline: flat(rock.outline),
    facets: rock.facets.length,
    corners: [
      sum(corners.map(({ x }) => x)),
      sum(corners.map(({ y }) => y)),
    ].map(fourPlaces),
    facings: [
      sum(rock.facets.map(({ facing }) => facing.x)),
      sum(rock.facets.map(({ facing }) => facing.y)),
      sum(rock.facets.map(({ facing }) => facing.z)),
    ].map(fourPlaces),
    lines: rock.lines.length,
    aura: rock.aura.length,
    marks: [sum(marks.map(({ x }) => x)), sum(marks.map(({ y }) => y))].map(
      fourPlaces,
    ),
    dots: rock.dots.flatMap(({ at, r }) => [at.x, at.y, r].map(fourPlaces)),
    glows: rock.glows.length,
  };
}

/** Each kind's sizes, as the catalog gives its hits at each. */
function sizesOf(kind: RockKindId): readonly RockSize[] {
  return ROCK_SIZES.filter((size) => rockKind(kind).hits[size] !== undefined);
}

describe("makeRock()", () => {
  it("draws as the kit's seeded() does, through createRandom()", () => {
    const random = createRandom(3);

    const draws = KIT_DRAWS.map(() => random());

    expect(draws).toEqual(KIT_DRAWS);
  });

  it.each(keysOf(KIT_GOLDEN.rocks))(
    "cuts a %s rock as the kit cuts it",
    (kind) => {
      const kit = KIT_GOLDEN.rocks[kind];

      const rock = makeRock(kind, goldenSize(kit.size), 3);

      expect(copied(rock)).toEqual(kit);
    },
  );

  it.each(KIT_GOLDEN.digests)(
    "cuts a $kind rock $size as the kit cuts it",
    ({ kind, size, ...kit }) => {
      const rock = makeRock(goldenKind(kind), goldenSize(size), 3);

      expect(brief(rock)).toEqual({ kind, size, ...kit });
    },
  );

  it.each(
    ROCK_KIND_IDS.flatMap((kind) =>
      sizesOf(kind).map((size) => [kind, size] as const),
    ),
  )("cuts a %s rock %s in facets within its reach", (kind, size) => {
    const rock = makeRock(kind, size, 5);
    const reach = Math.max(...rock.outline.map(({ x, y }) => Math.hypot(x, y)));

    const corners = rock.facets.flatMap(({ points }) => points);

    expect(rock.facets.length).toBeGreaterThan(0);
    expect(
      corners.filter(({ x, y }) => Math.hypot(x, y) > reach + 1e-9),
    ).toEqual([]);
  });

  it("cuts the same rock again from the same seed", () => {
    const first = makeRock("volatile", "large", 7);

    const again = makeRock("volatile", "large", 7);

    expect(again).toEqual(first);
  });

  it("cuts another rock from another seed", () => {
    const first = makeRock("stone", "small", 0);

    const other = makeRock("stone", "small", 1);

    expect(other.outline).not.toEqual(first.outline);
  });

  it("keeps a rock's dome as its rim, inside its outline, which a crystal's gems stand out of", () => {
    const [crystal, stone] = [
      makeRock("crystal", "large", 3),
      makeRock("stone", "large", 3),
    ];

    expect(crystal.outline).not.toEqual(crystal.rim);
    expect(stone.outline).toEqual(stone.rim);
  });

  it("throws for a size a kind isn't cut at", () => {
    const cutting = (): RockShape => makeRock("boulder", "small", 3);

    expect(cutting).toThrow(RangeError);
  });
});

describe("makeRock()'s set pieces", () => {
  it.each(SET_PIECES)("cuts a %s boulder as the plain one is cut", (kind) => {
    expect(cutOf(kind, "boulder")).toEqual(cutOf("boulder", "boulder"));
  });

  it("fissures a crumbling boulder round its rim, beside its seam", () => {
    const rock = makeRock("crumbling", "boulder", 3);

    const fissures = rock.lines.slice(1);

    expect({
      deep: rock.lines.every(({ tone }) => tone === "deep"),
      fissures: fissures.length,
      fromRim: fissures.every(({ points: [from] }) =>
        from === undefined ? false : Math.hypot(from.x, from.y) > 0.85,
      ),
    }).toEqual({ deep: true, fissures: 5, fromRim: true });
  });

  it("rivets an ironclad boulder round its rind, its plates seamed and sheened", () => {
    const rock = makeRock("ironclad", "boulder", 3);

    expect({
      rivets: rock.dots.length,
      seams: rock.lines.filter(({ tone }) => tone === "deep").length,
      sheens: rock.lines.filter(({ tone }) => tone === "sheen").length,
    }).toEqual({ rivets: 11, seams: 5, sheens: 1 });
  });

  it("glows a storm boulder's seams from its heart, as a volatile rock's do", () => {
    const rock = makeRock("stormheart", "boulder", 3);

    expect({
      seams: rock.lines.filter(({ tone }) => tone === "core").length,
      glows: rock.glows.map(({ tone }) => tone),
    }).toEqual({ seams: 15, glows: ["core", "core"] });
  });
});

describe("cutOf()", () => {
  it.each(ROCK_KIND_IDS)(
    "cuts a %s rock at each size the catalog gives it, and no other",
    (kind) => {
      const cut = ROCK_SIZES.filter((size) => cutOf(kind, size) !== null);

      expect(cut).toEqual(sizesOf(kind));
    },
  );
});
