import { createRandom } from "@fz/core/random";
import { ORIGIN, type Point, circle } from "../shapes";
import { billionths } from "../testing/pure";
import {
  type Coat,
  KIND_BODY,
  KIND_SQUARE,
  type KindArt,
  coat,
  kindBody,
  onSquare,
  polar,
  strand,
  strokes,
} from "./kind_art";

/** A whole coat, as the kinds grow theirs. */
const WHOLE: Coat = { count: 20, reach: 1.2, vary: 0.1, bend: 0.3, seed: 7 };

/** How far round a whole coat's strands are spaced, in radians. */
const STEP = (2 * Math.PI) / WHOLE.count;

/** Where no point is. */
const NOWHERE: Point = { x: NaN, y: NaN };

/** Returns a point's angle from the middle, in radians clockwise from the right. */
function angleOf({ x, y }: Point): number {
  return Math.atan2(y, x);
}

/** Returns a point's distance from the middle. */
function radiusOf({ x, y }: Point): number {
  return Math.hypot(x, y);
}

/** Returns how far round it is from one angle to another, in radians, the shorter way, clockwise above 0. */
function turnBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** Returns how far a point lies round from an angle, in radians, the shorter way, either side. */
function offAngle(point: Point, angle: number): number {
  return Math.abs(turnBetween(angle, angleOf(point)));
}

/** Returns a strand's root, its first point. */
function rootOf(points: readonly Point[]): Point {
  return points[0] ?? NOWHERE;
}

/** Returns a strand's tip, its last point. */
function tipOf(points: readonly Point[]): Point {
  return points.at(-1) ?? NOWHERE;
}

describe("onSquare", () => {
  it("draws the kinds' square over as much of a game's square as it fills, in device pixels, sizes and places alike", () => {
    const right = circle({ x: KIND_SQUARE / 2, y: -10 }, 15, { color: 1 });

    expect(onSquare([right], { unit: 80, pixelRatio: 2 }, 0.5)).toEqual([
      circle({ x: 20, y: -4 }, 6, { color: 1 }),
    ]);
  });
});

describe("polar", () => {
  it.each([
    [0, { x: 2, y: 0 }],
    [Math.PI / 2, { x: 0, y: 2 }],
    [Math.PI, { x: -2, y: 0 }],
  ])(
    "lies at %f radians clockwise from the right, down the screen at a quarter turn",
    (angle, point) => {
      const { x, y } = polar(angle, 2);

      expect({ x: billionths(x), y: billionths(y) }).toEqual(point);
    },
  );
});

describe("kindBody", () => {
  it("draws a kind's fur in an ink at a lift, then its body in the ink over it, about its body's middle wherever it is seated", () => {
    const art: KindArt = {
      seat: { x: 3, y: 5 },
      fur: (ink, lift) => [circle({ x: lift, y: 0 }, 2, { color: ink })],
    };

    expect(kindBody(art, 0x123456, 1.5)).toEqual([
      circle({ x: 1.5, y: 0 }, 2, { color: 0x123456 }),
      circle(ORIGIN, KIND_BODY, { color: 0x123456 }),
    ]);
  });
});

describe("strand", () => {
  it("runs from its root at its angle out to its tip, carried round by its bend", () => {
    const points = strand(0.5, 20, 40, 0.25);

    expect({
      root: [radiusOf(rootOf(points)), angleOf(rootOf(points))].map(billionths),
      tip: [radiusOf(tipOf(points)), angleOf(tipOf(points))].map(billionths),
    }).toEqual({ root: [20, 0.5], tip: [40, 0.75] });
  });

  it("bows the way its tip is carried, a curve rather than a line", () => {
    const points = strand(0, 20, 40, 0.5);

    expect(angleOf(points[4] ?? NOWHERE)).toBeGreaterThan(0);
  });
});

describe("strokes", () => {
  it("draws each strand in an ink a width wide, round at its ends and its corners", () => {
    const drawn = strokes(
      [
        [
          { x: 0, y: 0 },
          { x: 4, y: 0 },
          { x: 4, y: 4 },
        ],
      ],
      0x123456,
      2,
    );

    expect(drawn.map(({ kind, color }) => [kind, color])).toEqual([
      ["line", 0x123456],
      ["line", 0x123456],
      ["circle", 0x123456],
      ["circle", 0x123456],
      ["circle", 0x123456],
    ]);
  });
});

describe("coat", () => {
  it("grows its count of strands, every one alike for its seed", () => {
    expect({
      count: coat(WHOLE, 0, createRandom).length,
      again: coat(WHOLE, 0, createRandom),
    }).toEqual({
      count: 20,
      again: coat(WHOLE, 0, createRandom),
    });
  });

  it("draws its strands from the seeded random it is handed, started at its seed, each at an even step and its reach where the random draws a half", () => {
    const seeds: number[] = [];
    const even = (seed: number): (() => number) => {
      seeds.push(seed);
      return () => 0.5;
    };

    const strands = coat(WHOLE, 0, even).map((points) => ({
      root: billionths(angleOf(rootOf(points))),
      tip: billionths(radiusOf(tipOf(points))),
    }));

    expect({ strands, seeds }).toEqual({
      strands: Array.from({ length: WHOLE.count }, (_, i) => ({
        root: billionths(Math.atan2(Math.sin(i * STEP), Math.cos(i * STEP))),
        tip: billionths(KIND_BODY * WHOLE.reach),
      })),
      seeds: [WHOLE.seed],
    });
  });

  it("grows its tips within its reach, give or take half its variation, at rest", () => {
    const tips = coat(WHOLE, 0, createRandom).map((points) =>
      radiusOf(tipOf(points)),
    );

    expect({
      least: Math.min(...tips) >= KIND_BODY * 1.15,
      most: Math.max(...tips) <= KIND_BODY * 1.25,
    }).toEqual({ least: true, most: true });
  });

  it("stands its strands straight out on end, 22% longer", () => {
    const rest = coat(WHOLE, 0, createRandom);

    expect(
      coat(WHOLE, 1, createRandom).map((points, i) => ({
        turned: billionths(offAngle(tipOf(points), angleOf(rootOf(points)))),
        longer: billionths(
          radiusOf(tipOf(points)) / radiusOf(tipOf(rest[i] ?? [])),
        ),
      })),
    ).toEqual(rest.map(() => ({ turned: 0, longer: 1.22 })));
  });

  it("stands its strands further out past on end, longer still, their tips carried round the other way", () => {
    const rest = coat(WHOLE, 0, createRandom);

    expect(
      coat(WHOLE, 1.5, createRandom).map((points, i) => ({
        turned: billionths(
          turnBetween(angleOf(rootOf(points)), angleOf(tipOf(points))),
        ),
        longer: billionths(
          radiusOf(tipOf(points)) / radiusOf(tipOf(rest[i] ?? [])),
        ),
      })),
    ).toEqual(rest.map(() => ({ turned: -WHOLE.bend / 2, longer: 1.33 })));
  });

  it("grows a whole coat all the way round, a strand to each step of the turn, give or take a quarter of one", () => {
    expect(
      coat(WHOLE, 0, createRandom).filter(
        (points, i) => offAngle(rootOf(points), i * STEP) > STEP / 4,
      ),
    ).toEqual([]);
  });

  it("grows a coat over an arc, its first strand at the arc's start and its last at its end, give or take a quarter step", () => {
    const strands = coat(
      { ...WHOLE, count: 11, arc: { from: Math.PI, to: 2 * Math.PI } },
      0,
      createRandom,
    );
    const quarter = Math.PI / 11 / 4;

    expect({
      first: offAngle(rootOf(strands[0] ?? []), Math.PI) <= quarter,
      last: offAngle(rootOf(strands.at(-1) ?? []), 2 * Math.PI) <= quarter,
    }).toEqual({ first: true, last: true });
  });
});
