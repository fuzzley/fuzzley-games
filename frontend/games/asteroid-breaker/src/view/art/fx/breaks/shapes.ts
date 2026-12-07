// How each kind of rock breaks as plain data: its own facets cut into shards,
// its dust puffs, its sparks and its glints, each made once from the rock's
// own seed.

import { createRandom } from "@fz/core/random";
import type { Point } from "@fz/phaser/shapes";
import { TURN } from "../../../../rules/angles";
import type { RockKindId } from "../../../../rules/catalog/rocks";
import { ROCK_OUTLINES, type Rock } from "../../../../rules/rocks/rocks";
import { ROCK_RADIUS } from "../../../../rules/tuning";
import { BREAK_MS } from "../../../effects/flourishes/timing";
import type { Facet, Part } from "../../rocks/cut";
import {
  type BySize,
  FIRST_SEED,
  bySize,
  rockShape,
} from "../../rocks/rock_art";
import type { RockShape } from "../../rocks/rock_shape";
import {
  type Facing,
  around,
  between,
  hull,
  polar,
  unitFacing,
} from "../../rocks/space";

/** How long a broken rock shows whole, flashing, before it comes apart, in milliseconds. */
export const WHOLE_MS = 30;

/**
 * Where a break's dust's ring starts and how far it spreads, and how wide
 * it is as it starts, each in shares of the rock's radius, its width as
 * thick as the dust.
 */
export const DUST_RING = { from: 0.7, spread: 1.05, width: 0.16 } as const;

/** How large a puff of dust is as it starts, and how much it grows, in shares of its own radius. */
export const PUFF_GROWS = { from: 0.7, by: 0.9 } as const;

/** Describes how a kind of rock comes apart, as the kit's `BREAK_STYLES` has it. */
interface BreakStyle {
  /** The shards that fly the whole time, at its largest; the rest are gone in a few frames. */
  readonly heroes: number;
  /** How far a hero flies, at least and at most, in the rock's radii. */
  readonly reach: readonly [number, number];
  /** The most a shard turns as it flies, in radians. */
  readonly spin: number;
  /** The size a shard ends at, as a share of its own. */
  readonly shrink: number;
  readonly sparks: number;
  readonly glints: number;
  /** How thick its dust is, 0 for none. */
  readonly dust: number;
  /** What its shards are cut from its facets as: as they are, as slivers, or as a few plates. */
  readonly cut: "facets" | "slivers" | "plates";
  /** The smaller rocks the kit draws it leaving, which the rules lay instead. */
  readonly pieces: number;
  /** How wide its sparks are, in field units. */
  readonly sparkWidth: number;
}

/** How a boulder comes apart, as the kit has it, which a set piece's builds on. */
const BOULDER_BREAK: BreakStyle = {
  heroes: 11,
  reach: [0.7, 1.25],
  spin: 1.8,
  shrink: 0.4,
  sparks: 10,
  glints: 0,
  dust: 1.5,
  cut: "facets",
  pieces: 3,
  sparkWidth: 0.1,
};

/**
 * How each kind of rock comes apart, as the kit has it, and each set
 * piece as a boulder does: the iron-rinded one in heavy plates and wide
 * sparks, as iron does, and the one with a volatile heart with less dust.
 */
const BREAK_STYLES: Readonly<Record<RockKindId, BreakStyle>> = {
  stone: {
    heroes: 6,
    reach: [0.85, 1.45],
    spin: 2.4,
    shrink: 0.45,
    sparks: 4,
    glints: 0,
    dust: 1,
    cut: "facets",
    pieces: 2,
    sparkWidth: 0.1,
  },
  ice: {
    heroes: 12,
    reach: [1.1, 1.95],
    spin: 4.6,
    shrink: 0.3,
    sparks: 0,
    glints: 5,
    dust: 0.45,
    cut: "slivers",
    pieces: 3,
    sparkWidth: 0.1,
  },
  crystal: {
    heroes: 5,
    reach: [0.85, 1.4],
    spin: 2.4,
    shrink: 0.45,
    sparks: 3,
    glints: 3,
    dust: 0.8,
    cut: "facets",
    pieces: 2,
    sparkWidth: 0.1,
  },
  // Heavy plates that barely turn, and bright, wide sparks.
  iron: {
    heroes: 7,
    reach: [0.85, 1.25],
    spin: 0.9,
    shrink: 0.6,
    sparks: 9,
    glints: 0,
    dust: 0.4,
    cut: "plates",
    pieces: 2,
    sparkWidth: 0.14,
  },
  volatile: {
    heroes: 7,
    reach: [1.0, 1.7],
    spin: 3,
    shrink: 0.35,
    sparks: 0,
    glints: 0,
    dust: 0,
    cut: "facets",
    pieces: 0,
    sparkWidth: 0.1,
  },
  lodestone: {
    heroes: 6,
    reach: [0.85, 1.4],
    spin: 2.2,
    shrink: 0.45,
    sparks: 4,
    glints: 0,
    dust: 0.9,
    cut: "facets",
    pieces: 2,
    sparkWidth: 0.1,
  },
  boulder: BOULDER_BREAK,
  crumbling: BOULDER_BREAK,
  ironclad: {
    ...BOULDER_BREAK,
    spin: 0.9,
    shrink: 0.6,
    sparks: 12,
    dust: 0.6,
    cut: "plates",
    sparkWidth: 0.14,
  },
  stormheart: { ...BOULDER_BREAK, dust: 0.8 },
};

/** Describes a piece of a broken rock that flies off and fades: one of its facets. */
export interface Shard {
  /** Its corners about its own middle, in shares of the rock's radius. */
  readonly points: readonly Point[];
  /** Its middle as the rock breaks, in shares of the rock's radius. */
  readonly at: Point;
  /** The way out from the rock's middle it flies, a unit long, before the blow pushes it. */
  readonly out: Point;
  /** How far its way is turned off that, in radians. */
  readonly sway: number;
  /** The way it faces, as the facet it was cut from did. */
  readonly facing: Facing;
  readonly part: Part;
  /** How far it flies, in shares of the rock's radius. */
  readonly reach: number;
  /** How far it turns as it flies, in radians, either way. */
  readonly spin: number;
  /** Its size as it goes, a share of its own. */
  readonly shrink: number;
  /** How long it flies, from the rock coming apart, in milliseconds. */
  readonly life: number;
  /** Whether it flies the whole time, where the rest are gone in a few frames. */
  readonly hero: boolean;
}

/** Describes a spark of light thrown from a point: a short line flying out, bright at its head. */
export interface Tick {
  /** The way it flies, in radians. */
  readonly angle: number;
  /** How far its head flies, in field units. */
  readonly reach: number;
  /** How long it is as it starts, in field units. */
  readonly length: number;
  /** How long after the break or the hit it starts, in milliseconds. */
  readonly delay: number;
  /** How long it flies, in milliseconds. */
  readonly life: number;
}

/** Describes where sparks start, in field units: how far from their point, and how wide. */
export interface TickStart {
  readonly from: number;
  readonly width: number;
}

/** Describes a puff of a break's dust, about the ring it spreads on. */
export interface Puff {
  /** Where round the ring it lies, before the rock's turn, in radians. */
  readonly angle: number;
  /** How far out it lies, as a share of the ring's radius. */
  readonly at: number;
  /** Its radius, in shares of the rock's. */
  readonly r: number;
}

/** Describes a glint of light a break of ice or crystal throws, a four-point star. */
export interface Glint {
  /** Where it shows, before the rock's turn, in shares of the rock's radius. */
  readonly at: Point;
  /** How long after the break it shows, in milliseconds. */
  readonly delay: number;
  /** Its radius at its fullest, in shares of the rock's. */
  readonly r: number;
  /** How far it is turned, in radians. */
  readonly turn: number;
}

/** Describes a rock's break, as plain data: its own facets as shards, its dust, its sparks and its glints. */
export interface Break {
  /** The rock that breaks, whose outline flashes before it comes apart. */
  readonly shape: RockShape;
  /** In the order they are drawn, each over those before it. */
  readonly shards: readonly Shard[];
  /** Thrown from its middle, in field units. */
  readonly sparks: readonly Tick[];
  /** How far from its middle its sparks start, and how wide they are. */
  readonly sparkStart: TickStart;
  /** Round the ring its dust spreads on. */
  readonly puffs: readonly Puff[];
  readonly glints: readonly Glint[];
  /** How thick its dust is, 0 for none. */
  readonly dust: number;
  /**
   * How far from its middle any of it is drawn, at most, in field units,
   * short of the pixel or so its finest lines and glints are drawn at
   * least: where it is drawn again past an edge it reaches across.
   */
  readonly reach: number;
}

/** Returns the middle of a polygon's corners. */
function middleOf(points: readonly Point[]): Point {
  let x = 0;
  let y = 0;
  for (const point of points) {
    x += point.x;
    y += point.y;
  }
  return { x: x / points.length, y: y / points.length };
}

/** Returns a polygon's area. */
function areaOf(points: readonly Point[]): number {
  let sum = 0;
  points.forEach((p, i) => {
    const q = around(points, i + 1);
    sum += p.x * q.y - q.x * p.y;
  });
  return Math.abs(sum) / 2;
}

/** The least area a body's facet flies at, in square radii: a dent's are too small. */
const LEAST_SHARD_AREA = 0.024;

/** Returns a triangle's two slivers, split from the middle of its shortest side to its far corner. */
function sliversOf(facet: Facet): readonly Facet[] {
  const { points } = facet;
  if (points.length !== 3) return [facet];
  const sides = points
    .map((from, i) => ({
      from,
      to: around(points, i + 1),
      apex: around(points, i + 2),
    }))
    .sort(
      (p, q) =>
        Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y) -
        Math.hypot(q.to.x - q.from.x, q.to.y - q.from.y),
    );
  const { from, to, apex } = around(sides, 0);
  const mid = middleOf([from, to]);
  return [
    { ...facet, points: [apex, from, mid] },
    { ...facet, points: [apex, mid, to] },
  ];
}

/**
 * Returns a rock's facets as a few heavy plates: its triangles joined in
 * runs, each plate the hull of a run, facing the way they face together,
 * and each of its flat tops halved.
 */
function platesOf(facets: readonly Facet[]): readonly Facet[] {
  const triangles = facets.filter(({ points }) => points.length === 3);
  const tops = facets.filter(({ points }) => points.length > 3);
  const run = Math.max(2, Math.round(triangles.length / 5));
  const plates: Facet[] = [];
  for (let i = 0; i < triangles.length; i += run) {
    const group = triangles.slice(i, i + run);
    const sum = (axis: keyof Facing): number =>
      group.reduce((total, { facing }) => total + facing[axis], 0);
    plates.push({
      points: hull(group.flatMap(({ points }) => points)),
      facing: unitFacing({ x: sum("x"), y: sum("y"), z: sum("z") }),
      part: "body",
    });
  }
  for (const top of tops) {
    const half = Math.floor(top.points.length / 2);
    plates.push({ ...top, points: top.points.slice(0, half + 1) });
    plates.push({
      ...top,
      points: [...top.points.slice(half), ...top.points.slice(0, 1)],
    });
  }
  return plates;
}

/**
 * Returns a rock's facets cut for breaking, a dent's left out, as its kind
 * comes apart: as they are, each triangle split into two slivers, or joined
 * into a few plates.
 */
function cutForBreaking(
  shape: RockShape,
  cut: BreakStyle["cut"],
): readonly Facet[] {
  const facets = shape.facets.filter(
    ({ points, part }) => part !== "body" || areaOf(points) > LEAST_SHARD_AREA,
  );
  switch (cut) {
    case "facets":
      return facets;
    case "slivers":
      return facets.flatMap(sliversOf);
    case "plates":
      return platesOf(facets);
  }
}

/**
 * Returns sparks thrown from a point, spread round a fan about a way, each
 * from its own draws: its angle, reach, length, delay and life, from spans
 * in the caller's units.
 */
export function makeTicks(
  random: () => number,
  count: number,
  how: {
    readonly fan: number;
    readonly reach: readonly [number, number];
    readonly length: readonly [number, number];
    readonly life: readonly [number, number];
    readonly delay: number;
  },
): readonly Tick[] {
  return Array.from({ length: count }, (_, i) => ({
    angle: ((i + between(random, 0.15, 0.85)) / count - 0.5) * how.fan,
    reach: between(random, ...how.reach),
    length: between(random, ...how.length),
    delay: between(random, 0, how.delay),
    life: between(random, ...how.life),
  }));
}

/**
 * Returns the corners of a four-point spark about the origin, its points a
 * radius out, turned by an angle, its waist a share of that.
 */
export function sparkPoints(
  r: number,
  pinch: number,
  turn: number,
): readonly Point[] {
  return Array.from({ length: 8 }, (_, i) =>
    polar(turn + (i / 8) * TURN, i % 2 === 1 ? r * pinch : r),
  );
}

/** Takes so many draws from a random and leaves them. */
function skip(random: () => number, draws: number): void {
  for (let i = 0; i < draws; i++) random();
}

/**
 * Returns a rock's break, as the kit makes it from a seed: its own facets,
 * cut as its kind comes apart, as the shards that fly, those spread round
 * it flying the whole time and the rest gone in a few frames; its sparks,
 * puffs of dust and glints. The same rock from the same seed breaks the
 * same every time; how far it has turned and the blow that broke it only
 * turn and push its pieces as they are drawn.
 *
 * Its seed is mixed by hand, as the kit mixes it, so each break is the one
 * the kit drew; and its draws are taken in the kit's order, those for the
 * smaller rocks the kit draws it leaving among them, which the rules lay
 * instead, so its sparks are the kit's too.
 */
export function makeBreak(shape: RockShape, seed: number): Break {
  const style = BREAK_STYLES[shape.kind];
  const random = createRandom(
    seed * 4099 + shape.kind.length * 17 + shape.size.length,
  );
  const big = shape.size === "large" || shape.size === "boulder";
  const small = shape.size === "small";
  const facets = cutForBreaking(shape, style.cut);
  const heroes = Math.max(
    3,
    Math.round(style.heroes * (big ? 1 : small ? 0.6 : 0.8)),
  );
  // The heroes are spread round the rock, so none of its sides is left bare.
  const byAngle = facets
    .map(({ points }, i) => {
      const { x, y } = middleOf(points);
      return { i, angle: Math.atan2(y, x) };
    })
    .sort((a, b) => a.angle - b.angle);
  const every = Math.max(1, byAngle.length / heroes);
  const chosen = new Set(
    Array.from(
      { length: heroes },
      (_, k) => around(byAngle, Math.floor(k * every + every / 2)).i,
    ),
  );
  const shards = facets.map((facet, i): Shard => {
    const at = middleOf(facet.points);
    const far = Math.hypot(at.x, at.y);
    const out =
      far < 0.06
        ? polar(between(random, 0, TURN), 1)
        : { x: at.x / far, y: at.y / far };
    const hero = chosen.has(i) || facet.part === "gem";
    const turnWay = random() < 0.5 ? -1 : 1;
    const sway = between(random, -0.28, 0.28);
    const reach = hero
      ? between(random, ...style.reach)
      : between(random, 0.25, 0.55);
    const spin = turnWay * between(random, 0.4, 1) * style.spin;
    const life = hero
      ? between(random, 0.82, 1) * (BREAK_MS - WHOLE_MS)
      : between(random, 110, 190);
    return {
      points: facet.points.map(({ x, y }) => ({ x: x - at.x, y: y - at.y })),
      at,
      out,
      sway,
      facing: facet.facing,
      part: facet.part,
      reach,
      spin,
      shrink: style.shrink,
      life,
      hero,
    };
  });
  // The kit's smaller rocks: a heading drawn for each, one way or the
  // other of two, and its turn and spin.
  const pieces = small ? 0 : style.pieces;
  skip(random, pieces * (pieces === 2 ? 3 : 4));
  const radius = ROCK_RADIUS[shape.size];
  const sparks = makeTicks(random, Math.round(style.sparks * (big ? 1 : 0.6)), {
    fan: TURN,
    reach: [0.75, 1.35],
    length: [0.22, 0.4],
    life: [160, 240],
    delay: 40,
  }).map((tick) => ({
    ...tick,
    reach: tick.reach * radius,
    length: Math.max(0.3, tick.length * radius * 0.6),
  }));
  const puffCount = style.dust > 0 ? (big ? 8 : 5) : 0;
  const puffs = Array.from({ length: puffCount }, (_, i) => ({
    angle: ((i + between(random, -0.3, 0.3)) / puffCount) * TURN,
    at: between(random, 0.9, 1.08),
    r: between(random, 0.11, 0.2),
  }));
  const glints = Array.from(
    { length: Math.round(style.glints * (big ? 1 : 0.6)) },
    () => {
      const angle = between(random, 0, TURN);
      return {
        at: polar(angle, between(random, 0.5, 1.5)),
        delay: between(random, 50, 250),
        r: between(random, 0.12, 0.22),
        turn: between(random, 0, 0.6),
      };
    },
  );
  const made = {
    shape,
    shards,
    sparks,
    sparkStart: { from: radius * 0.45, width: style.sparkWidth },
    puffs,
    glints,
    dust: style.dust,
  };
  return { ...made, reach: reachOf(made) };
}

/** Returns the farthest of some points from the origin. */
function farthestOf(points: readonly Point[]): number {
  return Math.max(0, ...points.map(({ x, y }) => Math.hypot(x, y)));
}

/**
 * Returns how far from a break's middle any of it is drawn, at most, in
 * field units: the rock whole, its shards at their reach, its dust's ring
 * and puffs spread out, its glints at their fullest, and its sparks' heads.
 */
function reachOf(made: Omit<Break, "reach">): number {
  const { shape, shards, sparks, sparkStart, puffs, glints, dust } = made;
  const spread = DUST_RING.from + DUST_RING.spread;
  const radii = [
    farthestOf(shape.outline),
    ...shards.map(
      ({ points, at, reach }) =>
        Math.hypot(at.x, at.y) + reach + farthestOf(points),
    ),
    ...(dust > 0 ? [spread + (DUST_RING.width * dust) / 2] : []),
    ...puffs.map(
      ({ at, r }) => spread * at + r * (PUFF_GROWS.from + PUFF_GROWS.by),
    ),
    ...glints.map(({ at, r }) => Math.hypot(at.x, at.y) + r),
  ];
  const thrown = sparks.map(
    ({ reach }) => sparkStart.from + reach + sparkStart.width / 2,
  );
  return Math.max(ROCK_RADIUS[shape.size] * Math.max(...radii), ...thrown);
}

/** Every kind and size of rock's outlines' breaks, each made once from the seed its outline is cut from. */
const ROCK_BREAKS: BySize<readonly Break[]> = bySize((kind, size) =>
  Array.from({ length: ROCK_OUTLINES }, (_, outline) =>
    makeBreak(rockShape({ kind, size, outline }), FIRST_SEED + outline),
  ),
);

/**
 * Returns how a rock of a kind and size breaks in one of its outlines: from
 * its own facets, by its own seed, the same every time.
 *
 * @throws {RangeError} For an outline a kind and size of rock isn't drawn in.
 */
export function breakOf(rock: Pick<Rock, "kind" | "size" | "outline">): Break {
  const made = ROCK_BREAKS[rock.kind][rock.size]?.[rock.outline];
  if (made === undefined) {
    throw new RangeError(
      `No ${rock.size} ${rock.kind} rock breaks in outline ${String(rock.outline)}.`,
    );
  }
  return made;
}
