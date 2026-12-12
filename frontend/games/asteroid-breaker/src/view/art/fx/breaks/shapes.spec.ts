import type { RockKindId, RockSize } from "../../../../rules/catalog/rocks";
import { ROCK_OUTLINES } from "../../../../rules/rocks/rocks";
import { ROCK_RADIUS } from "../../../../rules/tuning";
import { fourPlaces } from "../../../../testing/numbers";
import { FIRST_SEED, rockShape } from "../../rocks/rock_art";
import { type RockShape, makeRock } from "../../rocks/rock_shape";
import { type Break, breakOf, makeBreak } from "./shapes";
import { KINDS_AND_SIZES, STONE } from "./testing/broken";

/** Returns a sum over a list. */
function sum<T>(items: readonly T[], of: (item: T) => number): number {
  return items.reduce((total, item) => total + of(item), 0);
}

/** Describes a break of the kit's by its counts and the sums of its pieces' numbers. */
interface KitBreak {
  readonly kind: RockKindId;
  readonly size: RockSize;
  readonly shards: number;
  readonly heroes: number;
  readonly heading: number;
  readonly reach: number;
  readonly spin: number;
  readonly life: number;
  readonly sparks: number;
  readonly sparkAngle: number;
  readonly sparkReach: number;
  readonly sparkLength: number;
  readonly sparkLife: number;
  readonly puffs: number;
  readonly puffAngle: number;
  readonly puffR: number;
  readonly glints: number;
  readonly glintR: number;
  readonly glintDelay: number;
  readonly facing: number;
}

/**
 * The kit's `makeBreak()` of each kind's largest rock, cut from the seed 3
 * and broken from it, at no turn, by a blow from the left: its counts and
 * the sums of its pieces' numbers, as the kit makes them, copied from the
 * kit to four places. The kit gives each shard its heading, the way out
 * and the blow's push together, and its sparks in the rock's radii.
 */
const KIT_BREAKS = [
  {
    kind: "stone",
    size: "large",
    shards: 23,
    heroes: 6,
    heading: -2.2105,
    reach: 13.2775,
    spin: 1.362,
    life: 4896.8906,
    sparks: 4,
    sparkAngle: -0.3147,
    sparkReach: 4.3228,
    sparkLength: 1.1434,
    sparkLife: 784.008,
    puffs: 8,
    puffAngle: 21.8838,
    puffR: 9.1492,
    glints: 0,
    glintR: 0,
    glintDelay: 0,
    facing: 15.8316,
  },
  {
    kind: "ice",
    size: "large",
    shards: 42,
    heroes: 12,
    heading: -0.449,
    reach: 29.8579,
    spin: -8.0832,
    life: 9351.7219,
    sparks: 0,
    sparkAngle: 0,
    sparkReach: 0,
    sparkLength: 0,
    sparkLife: 0,
    puffs: 8,
    puffAngle: 21.9641,
    puffR: 9.4318,
    glints: 5,
    glintR: 3.5489,
    glintDelay: 794.9751,
    facing: 23.5444,
  },
  {
    kind: "crystal",
    size: "large",
    shards: 28,
    heroes: 12,
    heading: 7.9719,
    reach: 19.9721,
    spin: -10.0851,
    life: 6595.0189,
    sparks: 3,
    sparkAngle: 0.2152,
    sparkReach: 3.329,
    sparkLength: 0.972,
    sparkLife: 692.2374,
    puffs: 8,
    puffAngle: 22.3113,
    puffR: 9.0263,
    glints: 3,
    glintR: -0.3773,
    glintDelay: 599.2939,
    facing: 21.0494,
  },
  {
    kind: "iron",
    size: "large",
    shards: 7,
    heroes: 7,
    heading: 1.6686,
    reach: 7.4192,
    spin: -0.2047,
    life: 2621.1236,
    sparks: 9,
    sparkAngle: 0.1517,
    sparkReach: 8.8565,
    sparkLength: 2.8239,
    sparkLife: 1948.3224,
    puffs: 8,
    puffAngle: 21.9145,
    puffR: 9.0286,
    glints: 0,
    glintR: 0,
    glintDelay: 0,
    facing: 4.0567,
  },
  {
    kind: "volatile",
    size: "large",
    shards: 33,
    heroes: 7,
    heading: -1.0546,
    reach: 19.1004,
    spin: 7.2417,
    life: 6328.9094,
    sparks: 0,
    sparkAngle: 0,
    sparkReach: 0,
    sparkLength: 0,
    sparkLife: 0,
    puffs: 0,
    puffAngle: 0,
    puffR: 0,
    glints: 0,
    glintR: 0,
    glintDelay: 0,
    facing: 23.9495,
  },
  {
    kind: "lodestone",
    size: "large",
    shards: 22,
    heroes: 6,
    heading: 2.4339,
    reach: 12.8744,
    spin: -4.0361,
    life: 4593.3488,
    sparks: 4,
    sparkAngle: -0.4587,
    sparkReach: 4.025,
    sparkLength: 1.2873,
    sparkLife: 817.4072,
    puffs: 8,
    puffAngle: 21.9399,
    puffR: 9.3001,
    glints: 0,
    glintR: 0,
    glintDelay: 0,
    facing: 13.6711,
  },
  {
    kind: "boulder",
    size: "boulder",
    shards: 51,
    heroes: 11,
    heading: 1.6717,
    reach: 27.0032,
    spin: -9.0489,
    life: 10358.8188,
    sparks: 10,
    sparkAngle: -0.2536,
    sparkReach: 10.3667,
    sparkLength: 2.8492,
    sparkLife: 2157.0101,
    puffs: 8,
    puffAngle: 22.0897,
    puffR: 9.3512,
    glints: 0,
    glintR: 0,
    glintDelay: 0,
    facing: 32.7175,
  },
] as const satisfies readonly KitBreak[];

/** How far the kit's blow from the left pushes a shard, as `shardPushOf()` writes it at no turn. */
const KIT_PUSH = { x: 0.38, y: 0 };

/** Returns a break as the kit's sums of it read, its sparks back in the rock's radii. */
function kitSumsOf(made: Break, kind: RockKindId, size: RockSize): KitBreak {
  const radius = ROCK_RADIUS[size];
  const { shards, sparks, puffs, glints } = made;
  return {
    kind,
    size,
    shards: shards.length,
    heroes: shards.filter(({ hero }) => hero).length,
    heading: fourPlaces(
      sum(
        shards,
        ({ out, sway }) =>
          Math.atan2(out.y + KIT_PUSH.y, out.x + KIT_PUSH.x) + sway,
      ),
    ),
    reach: fourPlaces(sum(shards, ({ reach }) => reach)),
    spin: fourPlaces(sum(shards, ({ spin }) => spin)),
    life: fourPlaces(sum(shards, ({ life }) => life)),
    sparks: sparks.length,
    sparkAngle: fourPlaces(sum(sparks, ({ angle }) => angle)),
    sparkReach: fourPlaces(sum(sparks, ({ reach }) => reach / radius)),
    // A spark of the kit's is drawn 0.6 of its length, and 0.3 units at least.
    sparkLength: fourPlaces(sum(sparks, ({ length }) => length / radius / 0.6)),
    sparkLife: fourPlaces(sum(sparks, ({ delay, life }) => delay + life)),
    puffs: puffs.length,
    puffAngle: fourPlaces(sum(puffs, ({ angle }) => angle)),
    puffR: fourPlaces(sum(puffs, ({ at, r }) => at + r)),
    glints: glints.length,
    glintR: fourPlaces(sum(glints, ({ at, r }) => r + at.x + at.y)),
    glintDelay: fourPlaces(sum(glints, ({ delay, turn }) => delay + turn)),
    facing: fourPlaces(
      sum(shards, ({ facing }) => facing.x + facing.y + facing.z),
    ),
  };
}

describe("makeBreak()", () => {
  it.each(KIT_BREAKS)(
    "breaks a $size $kind as the kit does, from its seed",
    (kit) => {
      const made = makeBreak(makeRock(kit.kind, kit.size, 3), 3);

      expect(kitSumsOf(made, kit.kind, kit.size)).toEqual(kit);
    },
  );

  it("throws a stone's own facets as its shards, each where it lay, but the dents, too small to fly", () => {
    const shape = rockShape({ kind: "stone", size: "large", outline: 0 });

    const laid = STONE.shards.map(({ points, at }) =>
      points.map(({ x, y }) => ({ x: x + at.x, y: y + at.y })),
    );

    const facets = shape.facets.map(({ points }) => points);
    expect({
      own: laid.every((points) =>
        facets.some(
          (facet) =>
            facet.length === points.length &&
            facet.every(
              (point, i) =>
                Math.abs(point.x - (points[i]?.x ?? NaN)) < 1e-12 &&
                Math.abs(point.y - (points[i]?.y ?? NaN)) < 1e-12,
            ),
        ),
      ),
      fewer: laid.length < facets.length,
    }).toEqual({ own: true, fewer: true });
  });

  it("splits ice's triangles into two slivers each", () => {
    const shape = rockShape({ kind: "ice", size: "small", outline: 0 });

    const made = makeBreak(shape, 1);

    expect(made.shards).toHaveLength(2 * shape.facets.length);
  });

  it("flies an ice facet of more than three corners whole, as only a triangle splits", () => {
    const square = [
      { x: -0.5, y: -0.5 },
      { x: 0.5, y: -0.5 },
      { x: 0.5, y: 0.5 },
      { x: -0.5, y: 0.5 },
    ];
    const shape: RockShape = {
      ...rockShape({ kind: "ice", size: "small", outline: 0 }),
      facets: [{ points: square, facing: { x: 0, y: 0, z: 1 }, part: "body" }],
    };

    const [shard, ...rest] = makeBreak(shape, 1).shards;

    expect({ points: shard?.points, rest }).toEqual({
      points: square,
      rest: [],
    });
  });

  it("joins iron's facets into a few heavy plates that barely turn", () => {
    const shape = rockShape({ kind: "iron", size: "large", outline: 0 });

    const made = makeBreak(shape, 1);

    expect({
      fewer: made.shards.length < shape.facets.length / 2,
      barely: made.shards.every(({ spin }) => Math.abs(spin) <= 0.9),
    }).toEqual({ fewer: true, barely: true });
  });

  it("throws more heroes, sparks and puffs the larger the rock", () => {
    const heroesOf = (size: RockSize): readonly number[] =>
      Array.from({ length: ROCK_OUTLINES }, (_, outline) => {
        const made = breakOf({ kind: "stone", size, outline });
        return made.shards.filter(({ hero }) => hero).length;
      });
    const of = (size: RockSize): object => {
      const made = breakOf({ kind: "stone", size, outline: 0 });
      return { sparks: made.sparks.length, puffs: made.puffs.length };
    };

    expect({
      large: heroesOf("large"),
      medium: heroesOf("medium"),
      small: heroesOf("small"),
      sizes: [of("large"), of("medium"), of("small")],
    }).toEqual({
      large: Array.from({ length: ROCK_OUTLINES }, () => 6),
      medium: Array.from({ length: ROCK_OUTLINES }, () => 5),
      small: Array.from({ length: ROCK_OUTLINES }, () => 4),
      sizes: [
        { sparks: 4, puffs: 8 },
        { sparks: 2, puffs: 5 },
        { sparks: 2, puffs: 5 },
      ],
    });
  });

  it("throws every gem of a crystal as a shard that flies the whole time", () => {
    const made = breakOf({ kind: "crystal", size: "medium", outline: 2 });

    const gems = made.shards.filter(({ part }) => part === "gem");

    expect({
      some: gems.length > 0,
      heroes: gems.every(({ hero }) => hero),
    }).toEqual({ some: true, heroes: true });
  });

  it("throws no dust off a volatile rock, which blasts", () => {
    const made = breakOf({ kind: "volatile", size: "large", outline: 0 });

    expect([made.dust, made.puffs]).toEqual([0, []]);
  });
});

describe("breakOf()", () => {
  it.each(KINDS_AND_SIZES)(
    "breaks a %s rock %s in each outline from the seed its outline is cut from, the same every time",
    (kind, size) => {
      const breaks = Array.from({ length: ROCK_OUTLINES }, (_, outline) =>
        breakOf({ kind, size, outline }),
      );

      expect({
        same: breaks.map((_, outline) => breakOf({ kind, size, outline })),
        seeded: breaks,
      }).toEqual({
        same: breaks,
        seeded: Array.from({ length: ROCK_OUTLINES }, (_, outline) =>
          makeBreak(rockShape({ kind, size, outline }), FIRST_SEED + outline),
        ),
      });
    },
  );

  it("breaks each outline its own way", () => {
    const first = breakOf({ kind: "stone", size: "large", outline: 0 });

    const second = breakOf({ kind: "stone", size: "large", outline: 1 });

    expect(second.shards).not.toEqual(first.shards);
  });

  it("throws for an outline no rock is drawn in", () => {
    expect(() =>
      breakOf({ kind: "stone", size: "large", outline: ROCK_OUTLINES }),
    ).toThrow(RangeError);
  });
});
