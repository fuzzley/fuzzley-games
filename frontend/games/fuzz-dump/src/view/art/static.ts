// Static: the bolt that runs along a row as it clears, with a spark at its
// head, and the sparks over the rails' tops when they are full. A bolt is a
// jagged line the length of its run, from just inside the left rail to past
// the right, in a few shapes the scene flickers between, shown only as far
// as its head has come. A spark is the design's bolt of lightning, its halo
// and its core each a frame of their own, as `@fz/phaser/fuzzball`'s
// `staticSparkCommands()` draws static's stars: the scene shows the halo at
// `SPARK_LOOK.haloAlpha` beneath the core.

import { hashOf, hashShareOf } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import { type StaticSparks, staticSparkCommands } from "@fz/phaser/fuzzball";
import {
  type ArtFrame,
  type ArtScale,
  type Point,
  centered,
  shifted,
  stroke,
  widthOf,
} from "@fz/phaser/shapes";
import { SPARK_LOOK } from "@fz/style/fuzzball";
import { COLUMNS } from "../../rules/tray/tray";
import type { ArtPalette } from "../colors/art_palette";
import {
  BOLT_SHAPES,
  type FrameName,
  SPARK_LAYERS,
  SPARKS,
  type Spark,
  boltFrame,
  sparkFrame,
} from "./frame_names";
import { HOUSE_GRID } from "./fuzzball_square";

/**
 * Says how a bolt runs, in squares from the tray's left wall and its row's
 * middle, as the design draws it: from just inside the left rail to as far
 * as its head goes, so far past the right wall, kinked every so far along,
 * each kink straying up or down by up to so far, in a line so wide.
 */
const BOLT = {
  from: -0.1,
  past: 0.4,
  kinkEvery: 0.28,
  jag: 0.22,
  width: 0.075,
} as const;

/** As far as a bolt's head goes, in squares from the tray's left wall. */
const BOLT_TO = COLUMNS + BOLT.past;

/**
 * Where a bolt's line starts along its row, in squares from the tray's left
 * wall: just inside the left rail, as the design draws it, wherever its
 * head sets off from.
 */
export const BOLT_FROM: number = BOLT.from;

/**
 * How strong the scene shows a spark's halo beneath its core, as
 * `SPARK_LOOK` has static's sparks drawn, for the scene, which reads
 * nothing of `@fz/style`.
 */
export const SPARK_HALO_ALPHA: number = SPARK_LOOK.haloAlpha;

/** How large each spark is, in squares from its middle to its tips, as the design draws them. */
const SPARK_SIZES = {
  head: 0.22,
  rail: 0.2,
} as const satisfies Readonly<Record<Spark, number>>;

/** The design's bolt of lightning, the spark's shape, its middle at the origin, in its size. */
const LIGHTNING: readonly Point[] = [
  { x: 0.1, y: -1 },
  { x: -0.5, y: 0.1 },
  { x: 0, y: 0.1 },
  { x: -0.2, y: 1 },
  { x: 0.5, y: -0.2 },
  { x: 0, y: -0.2 },
];

/** Salts the hash that strays each of a bolt's kinks. */
const KINK_SALT = 0x6b696e6b;

/** Salts the hash that picks which of its shapes a bolt shows. */
const SHAPE_SALT = 0x626f6c74;

/**
 * Returns where each of a bolt's kinks lies, in squares from its start,
 * along its row and up or down from its middle, its ends on the middle.
 */
function kinksOf(shape: number): readonly Point[] {
  const length = BOLT_TO - BOLT.from;
  const kinks = Math.round(length / BOLT.kinkEvery);
  return Array.from({ length: kinks + 1 }, (_, i) => ({
    x: (length * i) / kinks,
    y:
      i === 0 || i === kinks
        ? 0
        : (hashShareOf(shape, i, 0, KINK_SALT) - 0.5) * 2 * BOLT.jag,
  }));
}

/** Describes where a bolt's frame is set: the point in it, in device pixels, that the scene sets where the bolt starts. */
export interface BoltLook {
  /** Where the bolt starts in its frame, its row's middle, at {@link BOLT_FROM}. */
  readonly start: Point;
}

/**
 * Returns where a bolt's frame is set at a scale: the scene sets the
 * frame's `start` where the bolt starts in its row, at {@link BOLT_FROM},
 * and crops it to its head, which a spark covers.
 */
export function boltLookOf(scale: ArtScale): BoltLook {
  const half = Math.ceil(widthOf(BOLT.width, scale) / 2);
  return { start: { x: half, y: Math.ceil(BOLT.jag * scale.unit) + half } };
}

/** Returns each of a bolt's shapes in a palette at a scale. */
function boltFrames(palette: ArtPalette, scale: ArtScale): readonly ArtFrame[] {
  const { start } = boltLookOf(scale);
  const width = widthOf(BOLT.width, scale);
  const length = (BOLT_TO - BOLT.from) * scale.unit;
  return BOLT_SHAPES.map((shape) => ({
    name: boltFrame(shape),
    width: Math.ceil(length) + 2 * start.x,
    height: 2 * start.y,
    commands: stroke(
      kinksOf(shape).map(({ x, y }) => ({
        x: x * scale.unit,
        y: y * scale.unit,
      })),
      { color: palette.static, width },
    ).map((command) => shifted(command, start)),
  }));
}

/** Returns a spark's halo and core in a palette at a scale, about its middle. */
function sparkOf(
  spark: Spark,
  palette: ArtPalette,
  scale: ArtScale,
): StaticSparks {
  const by = HOUSE_GRID * scale.unit;
  const size = SPARK_SIZES[spark] / HOUSE_GRID;
  return staticSparkCommands(
    by,
    [
      {
        kind: "star",
        points: LIGHTNING.map(({ x, y }) => ({ x: x * size, y: y * size })),
      },
    ],
    {
      core: palette.sparkCore,
      halo: palette.static,
      pixelRatio: scale.pixelRatio,
    },
  );
}

/** Returns each spark's halo and core in a palette at a scale, a frame each about its middle. */
function sparkFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return SPARKS.flatMap((spark) => {
    const drawn = sparkOf(spark, palette, scale);
    const layers = { halo: drawn.halos, core: drawn.cores };
    return SPARK_LAYERS.map((layer) =>
      centered(sparkFrame(spark, layer), layers[layer]),
    );
  });
}

/** Returns every frame of static in a palette at a scale: each bolt's shape, then each spark's halo and core. */
export function staticFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [...boltFrames(palette, scale), ...sparkFrames(palette, scale)];
}

/**
 * Returns which of its shapes a row's bolt shows in a wave of a chain at a
 * flicker, a count that steps as the bolt flickers, held at 0 for Less
 * motion: another shape for each row and wave, from the hash of both.
 */
export function boltShapeOf(
  wave: number,
  row: number,
  flicker: number,
): FrameName {
  return boltFrame(
    itemAt(
      BOLT_SHAPES,
      hashOf(wave, row, flicker, SHAPE_SALT) % BOLT_SHAPES.length,
    ),
  );
}
