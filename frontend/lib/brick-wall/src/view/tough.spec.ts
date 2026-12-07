import {
  type SlabShares,
  TILE_SLAB,
  slabBody,
  slabCommands,
} from "@fz/phaser/bricks";
import {
  type Area,
  type ArtFrame,
  type ArtScale,
  type CircleCommand,
  type DrawCommand,
  type Point,
  type PolygonCommand,
  inset,
} from "@fz/phaser/shapes";
import {
  billionths,
  distanceToSegment,
  frameNamed,
} from "@fz/phaser/testing/pure";
import { cellArea } from "./art";
import {
  CRACKS,
  PIPS,
  type ToughFrameNames,
  cracksCommands,
  pipsCommands,
  toughFrames,
} from "./tough";

const SLACK = 1e-9;
const MARK = 0xffffff;
const SCALE: ArtScale = { unit: 62, pixelRatio: 2 };
const PIXEL_RATIOS: readonly number[] = [1, 1.25, 1.5, 2, 2.625, 3];

const CUT_SLAB = {
  ...TILE_SLAB,
  corner: 0,
  cut: 0.11,
} as const satisfies SlabShares;

const NAMES: ToughFrameNames = {
  pips: (count) => `pips-${String(count)}`,
  cracks: (count) => `cracks-${String(count)}`,
};

function detailedScales(pixelRatio: number): readonly ArtScale[] {
  const least = Math.ceil(30 * pixelRatio);
  return Array.from({ length: 128 - least + 1 }, (_, i) => ({
    unit: least + i,
    pixelRatio,
  }));
}

function pipsIn(frame: ArtFrame): readonly CircleCommand[] {
  return frame.commands.filter(
    (command): command is CircleCommand =>
      command.kind === "circle" && command.color === MARK,
  );
}

function cracksIn(frame: ArtFrame): readonly PolygonCommand[] {
  return frame.commands.filter(
    (command: DrawCommand): command is PolygonCommand =>
      command.kind === "polygon" && command.color === MARK,
  );
}

type End = readonly [Point, Point];

function endsOf(crack: PolygonCommand): readonly [End, End] {
  const { points } = crack;
  const half = points.length / 2;
  const at = (i: number): Point => points[i] ?? { x: NaN, y: NaN };
  return [
    [at(0), at(points.length - 1)],
    [at(half - 1), at(half)],
  ];
}

function middleOf([a, b]: End): Point {
  return { x: billionths((a.x + b.x) / 2), y: billionths((a.y + b.y) / 2) };
}

function lengthOf([a, b]: End): number {
  return billionths(Math.hypot(a.x - b.x, a.y - b.y));
}

function cutOf([a, b]: End): "across" | "down" | "aslant" {
  if (billionths(a.y) === billionths(b.y)) return "across";
  return billionths(a.x) === billionths(b.x) ? "down" : "aslant";
}

function gapBetween(pip: CircleCommand, crack: PolygonCommand): number {
  const { points } = crack;
  const nearest = Math.min(
    ...points.map((from, i) =>
      distanceToSegment(pip, from, points[(i + 1) % points.length] ?? from),
    ),
  );
  return nearest - pip.radius;
}

function pastOutline(point: Point, outline: readonly Point[]): number {
  return Math.max(
    ...outline.flatMap((from, i) => {
      const to = outline[(i + 1) % outline.length] ?? from;
      const across = to.x - from.x;
      const down = to.y - from.y;
      const length = Math.hypot(across, down);
      return length === 0
        ? []
        : [((point.x - from.x) * down - (point.y - from.y) * across) / length];
    }),
  );
}

function pastRoundRect(point: Point, area: Area, radius: number): number {
  const inner = inset(area, radius);
  const across = Math.max(inner.x - point.x, point.x - inner.x - inner.width);
  const down = Math.max(inner.y - point.y, point.y - inner.y - inner.height);
  const outside = Math.hypot(Math.max(across, 0), Math.max(down, 0));
  return outside + Math.min(Math.max(across, down), 0) - radius;
}

function cutBodyOutline(cell: Area): readonly Point[] {
  const body = slabCommands(cell, 0x112233, CUT_SLAB)[1];
  if (body?.kind !== "polygon") throw new Error("Expected polygon slab body");
  return body.points;
}

function roundedBodyRect(cell: Area): {
  readonly area: Area;
  readonly radius: number;
} {
  const body = slabCommands(cell, 0x112233, TILE_SLAB)[1];
  if (body?.kind !== "roundRect") {
    throw new Error("Expected roundRect slab body");
  }
  return { area: body, radius: body.radius };
}

const DRAWN = toughFrames(
  { mark: MARK },
  SCALE,
  (cell) => slabBody(cell, TILE_SLAB),
  NAMES,
);

describe("toughFrames", () => {
  it("returns 2..6 pips frames and 1..5 cracks frames, each cell-sized", () => {
    expect(
      DRAWN.map(({ name, width, height }) => [name, width, height]),
    ).toEqual(
      [...PIPS.map(NAMES.pips), ...CRACKS.map(NAMES.cracks)].map((name) => [
        name,
        62,
        62,
      ]),
    );
  });

  it("places a die's 5 pips slightly above center, a fifth of the cell apart", () => {
    const pips = pipsIn(frameNamed(DRAWN, NAMES.pips(5)));

    expect(
      pips.map(({ x, y, radius }) => ({
        x: billionths(x),
        y: billionths(y),
        radius: billionths(radius),
      })),
    ).toEqual(
      [
        [18.6, 17.36],
        [43.4, 17.36],
        [31, 29.76],
        [18.6, 42.16],
        [43.4, 42.16],
      ].map(([x, y]) => ({ x, y, radius: 4.092 })),
    );
  });

  it.each(PIPS)("draws %i pips in mark color with nothing else", (pips) => {
    const frame = frameNamed(DRAWN, NAMES.pips(pips));

    expect([pipsIn(frame).length, frame.commands.length]).toEqual([pips, pips]);
  });

  it.each(CRACKS)(
    "draws %i cracks in mark color with nothing else",
    (cracks) => {
      const frame = frameNamed(DRAWN, NAMES.cracks(cracks));

      expect([cracksIn(frame).length, frame.commands.length]).toEqual([
        cracks,
        cracks,
      ]);
    },
  );

  it("cuts each crack's inner end square and outer end along the top, left, or right edge (never the bottom lip)", () => {
    const cracks = cracksIn(frameNamed(DRAWN, NAMES.cracks(5)));

    const ends = cracks.map((crack) => {
      const [outer, inner] = endsOf(crack);
      return {
        outerCut: cutOf(outer),
        outerMiddle: middleOf(outer),
        innerWidth: lengthOf(inner),
      };
    });

    expect(ends).toEqual(
      [
        { outerCut: "across", x: 2 + 0.41 * 58, y: 2 },
        { outerCut: "down", x: 60, y: 2 + 0.59 * 58 },
        { outerCut: "down", x: 2, y: 2 + 0.39 * 58 },
        { outerCut: "down", x: 2, y: 2 + 0.62 * 58 },
        { outerCut: "across", x: 2 + 0.8 * 58, y: 2 },
      ].map(({ outerCut, x, y }) => ({
        outerCut,
        outerMiddle: { x: billionths(x), y: billionths(y) },
        innerWidth: 2,
      })),
    );
  });

  it("omits cracks under 30 CSS pixels per unit while keeping pips", () => {
    const frames = toughFrames(
      { mark: MARK },
      { unit: 58, pixelRatio: 2 },
      (cell) => slabBody(cell, TILE_SLAB),
      NAMES,
    );

    expect({
      pips6: pipsIn(frameNamed(frames, NAMES.pips(6))).length,
      cracks: CRACKS.map(
        (count) => frameNamed(frames, NAMES.cracks(count)).commands.length,
      ),
    }).toEqual({
      pips6: 6,
      cracks: [0, 0, 0, 0, 0],
    });
  });
});

describe("pipsCommands and cracksCommands", () => {
  it("offsets pips by a non-origin cell's x and y", () => {
    const pips = pipsCommands(
      { x: 10, y: 20, width: 50, height: 50 },
      5,
      MARK,
    ).filter((command): command is CircleCommand => command.kind === "circle");

    expect(
      pips.map(({ x, y, radius }) => ({
        x: billionths(x),
        y: billionths(y),
        radius: billionths(radius),
      })),
    ).toEqual(
      [
        [25, 34],
        [45, 34],
        [35, 44],
        [25, 54],
        [45, 54],
      ].map(([x, y]) => ({ x, y, radius: 3.3 })),
    );
  });

  it("returns no commands for 0 cracks and rejects negative, fractional, or oversized counts", () => {
    const body = { x: 2, y: 2, width: 58, height: 58 };
    const style = { color: MARK, width: 2 };

    expect(cracksCommands(body, 0, style)).toEqual([]);
    for (const bad of [-1, 6, 2.5]) {
      expect(() => cracksCommands(body, bad, style)).toThrow(RangeError);
    }
  });
});

describe.each(PIXEL_RATIOS)(
  "toughFrames cracks across scales at pixelRatio %f",
  (pixelRatio) => {
    const drawn = detailedScales(pixelRatio).map((scale) => {
      const frames = toughFrames(
        { mark: MARK },
        scale,
        (cell) => slabBody(cell, TILE_SLAB),
        NAMES,
      );
      return {
        scale,
        pips: PIPS.flatMap((count) =>
          pipsIn(frameNamed(frames, NAMES.pips(count))),
        ),
        cracks: cracksIn(frameNamed(frames, NAMES.cracks(5))),
      };
    });

    it("keeps every crack at least one device pixel clear of every pip", () => {
      const touching = drawn.flatMap(({ scale, pips, cracks }) =>
        pips.flatMap((pip) =>
          cracks
            .map((crack, i) => ({
              unit: scale.unit,
              crack: i + 1,
              gap: gapBetween(pip, crack),
            }))
            .filter(({ gap }) => gap < 1),
        ),
      );

      expect(touching).toEqual([]);
    });

    it("keeps every crack inside both rounded and cut-corner tile bodies and off the bottom lip", () => {
      const outside = drawn.flatMap(({ scale, cracks }) => {
        const cell = cellArea(scale);
        const rounded = roundedBodyRect(cell);
        const cut = cutBodyOutline(cell);
        return cracks.flatMap((crack, i) =>
          crack.points
            .filter(
              (point) =>
                pastRoundRect(point, rounded.area, rounded.radius) > SLACK ||
                pastOutline(point, cut) > SLACK,
            )
            .map(() => `crack ${String(i + 1)} at ${String(scale.unit)}`),
        );
      });

      expect(outside).toEqual([]);
    });

    it("draws every crack at least one CSS pixel wide", () => {
      const narrow = drawn.flatMap(({ scale, cracks }) =>
        cracks
          .filter((crack) => lengthOf(endsOf(crack)[1]) < pixelRatio)
          .map(() => scale.unit),
      );

      expect(narrow).toEqual([]);
    });
  },
);
