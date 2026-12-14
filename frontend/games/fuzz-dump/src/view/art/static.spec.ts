import type {
  ArtFrame,
  DrawCommand,
  LineCommand,
  PolygonCommand,
} from "@fz/phaser/shapes";
import { frameNamed } from "@fz/phaser/testing/pure";
import { COLUMNS } from "../../rules/tray/tray";
import {
  BOLT_SHAPES,
  SPARKS,
  SPARK_LAYERS,
  boltFrame,
  sparkFrame,
} from "./frame_names";
import { boltLookOf, boltShapeOf, staticFrames } from "./static";
import { SMALLEST_SCALE, SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";

/** Static's frames in the specs' palette, at their scale. */
const STATIC = staticFrames(SPEC_PALETTE, SPEC_SCALE);

/** Returns whether a shape is a straight line. */
function isLine(command: DrawCommand): command is LineCommand {
  return command.kind === "line";
}

/** Returns whether a shape is a polygon. */
function isPolygon(command: DrawCommand): command is PolygonCommand {
  return command.kind === "polygon";
}

/** Returns the points a bolt's frame runs through, in squares from where it starts, along its row and from its middle. */
function kinksOf(frame: ArtFrame): readonly { x: number; y: number }[] {
  const { start } = boltLookOf(SPEC_SCALE);
  const lines = frame.commands.filter(isLine);
  return [
    ...lines.map(({ from }) => from),
    ...lines.slice(-1).map(({ to }) => to),
  ].map(({ x, y }) => ({
    x: (x - start.x) / SPEC_SCALE.unit,
    y: (y - start.y) / SPEC_SCALE.unit,
  }));
}

/** Returns how far across and down a frame's polygons reach, in squares. */
function polygonSpanOf(frame: ArtFrame): { across: number; down: number } {
  const points = frame.commands
    .filter(isPolygon)
    .flatMap(({ points }) => points);
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  return {
    across: (Math.max(...xs) - Math.min(...xs)) / SPEC_SCALE.unit,
    down: (Math.max(...ys) - Math.min(...ys)) / SPEC_SCALE.unit,
  };
}

describe("staticFrames", () => {
  it("draws each of a bolt's shapes, then each spark's halo and core, each once", () => {
    expect(STATIC.map(({ name }) => name)).toEqual([
      ...BOLT_SHAPES.map(boltFrame),
      ...SPARKS.flatMap((spark) =>
        SPARK_LAYERS.map((layer) => sparkFrame(spark, layer)),
      ),
    ]);
  });

  it.each(BOLT_SHAPES)("draws bolt %s in static's color alone", (shape) => {
    const colors = new Set(
      frameNamed(STATIC, boltFrame(shape)).commands.map(({ color }) => color),
    );

    expect([...colors]).toEqual([SPEC_PALETTE.static]);
  });

  it.each(BOLT_SHAPES)(
    "runs bolt %s along its row from where it starts to 0.4 of a square past the right wall, kinked every 0.28 or so, each kink within 0.22 of the row's middle, its ends on it",
    (shape) => {
      const kinks = kinksOf(frameNamed(STATIC, boltFrame(shape)));
      const steps = kinks
        .slice(1)
        .map((kink, i) => kink.x - (kinks[i]?.x ?? 0));

      const jag = Math.max(...kinks.map(({ y }) => Math.abs(y)));

      expect({
        ends: [kinks[0], kinks.at(-1)],
        steps: steps.every((step) => step > 0.27 && step < 0.29),
        jagged: jag > 0.1 && jag <= 0.22,
      }).toEqual({
        ends: [
          { x: 0, y: 0 },
          { x: expect.closeTo(COLUMNS + 0.5, 9) as unknown, y: 0 },
        ],
        steps: true,
        jagged: true,
      });
    },
  );

  it("draws each of a bolt's shapes jagged its own way", () => {
    const shapes = BOLT_SHAPES.map((shape) =>
      JSON.stringify(kinksOf(frameNamed(STATIC, boltFrame(shape)))),
    );

    expect(new Set(shapes).size).toBe(BOLT_SHAPES.length);
  });

  it.each([
    [SPEC_SCALE, 8],
    [SMALLEST_SCALE, 2],
    [{ unit: 10, pixelRatio: 2 }, 2],
  ])(
    "draws a bolt's line 0.075 of a square wide, a CSS pixel at least, at a square of $unit device pixels",
    (scale, width) => {
      const frame = frameNamed(staticFrames(SPEC_PALETTE, scale), boltFrame(0));

      expect([
        ...new Set(frame.commands.filter(isLine).map((line) => line.width)),
      ]).toEqual([width]);
    },
  );

  it.each(SPARKS)(
    "draws the %s spark's halo in static's color and its core in the spark's",
    (spark) => {
      const colorsOf = (frame: ArtFrame): readonly number[] => [
        ...new Set(frame.commands.map(({ color }) => color)),
      ];

      expect({
        halo: colorsOf(frameNamed(STATIC, sparkFrame(spark, "halo"))),
        core: colorsOf(frameNamed(STATIC, sparkFrame(spark, "core"))),
      }).toEqual({
        halo: [SPEC_PALETTE.static],
        core: [SPEC_PALETTE.sparkCore],
      });
    },
  );

  it.each([
    ["head", 0.22],
    ["rail", 0.2],
  ] as const)(
    "draws the %s spark's core as the design's bolt of lightning, %s of a square from its middle to its tips",
    (spark, size) => {
      expect(
        polygonSpanOf(frameNamed(STATIC, sparkFrame(spark, "core"))),
      ).toEqual({
        across: expect.closeTo(size, 9) as unknown,
        down: expect.closeTo(2 * size, 9) as unknown,
      });
    },
  );

  it.each(SPARKS)("draws the %s spark's halo round its core", (spark) => {
    const halo = frameNamed(STATIC, sparkFrame(spark, "halo"));
    const core = frameNamed(STATIC, sparkFrame(spark, "core"));

    expect({
      wider: halo.width > core.width,
      taller: halo.height > core.height,
    }).toEqual({ wider: true, taller: true });
  });
});

describe("boltShapeOf", () => {
  it("shows a row's bolt in more than one shape across the waves of a chain", () => {
    const shapes = new Set(
      Array.from({ length: 16 }, (_, wave) => boltShapeOf(wave, 9, 0)),
    );

    expect(shapes.size).toBeGreaterThan(1);
  });

  it("shows a row's bolt in the same shape for the same wave, row and flicker", () => {
    expect(boltShapeOf(3, 9, 5)).toBe(boltShapeOf(3, 9, 5));
  });

  it("shows the rows' bolts in every shape across a wave's rows and flickers", () => {
    const shapes = new Set(
      Array.from({ length: 14 }, (_, row) =>
        Array.from({ length: 4 }, (__, flicker) =>
          boltShapeOf(1, row, flicker),
        ),
      ).flat(),
    );

    expect([...shapes].sort()).toEqual(BOLT_SHAPES.map(boltFrame).sort());
  });
});
